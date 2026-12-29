// @vitest-environment jsdom
// Тесты AuthContext.tsx — TEST_COVERAGE_PLAN этап 2 п.10 (остаток).
//
// Самое ценное здесь — таймер проактивного refresh (scheduleRefresh: за 60с
// до истечения expiresIn, с полом в 5с) и реальное поведение doRefresh при
// провале: очищает accessToken ТОЛЬКО при явном HTTP 401 (см. doRefresh в
// AuthContext.tsx) — сетевая ошибка/5xx токен НЕ трогают. Тесты фиксируют это
// как есть, а не то, что можно было бы ожидать от «logout on any failure».
//
// Контекст не хранит отдельный "user" — только accessToken/isAuthenticated,
// поэтому пункт «login stores token+user state» проверяется как токен+флаг.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { act, cleanup, render, renderHook, waitFor } from '@testing-library/react';
import { useEffect, type ReactNode } from 'react';
import { AuthProvider } from './AuthProvider';
import { useAuth } from './authContext';
import { resetRefreshLockForTests } from './refreshSession';

interface TelegramWindow extends Window {
  Telegram?: { WebApp?: { initData?: string } };
}

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
  } as unknown as Response;
}

function wrapper({ children }: { children: ReactNode }) {
  return <AuthProvider>{children}</AuthProvider>;
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  delete (window as unknown as TelegramWindow).Telegram;
  localStorage.clear();
  sessionStorage.clear();
  // Модульный in-flight замок refreshSession.ts переживает между тестами —
  // предыдущий кейс мог переключить fake timers на реальные до того, как его
  // ретраи отработали, оставив промис навсегда pending (см. resetRefreshLockForTests).
  resetRefreshLockForTests();
});

afterEach(() => {
  // vite.config.ts не включает test.globals — RTL проверяет afterEach через
  // globalThis и не находит его, поэтому не регистрирует автоочистку сама:
  // без явного cleanup() смонтированные тут AuthProvider не размонтируются,
  // их online/visibilitychange-листенеры переживают тест и ловят события
  // следующих кейсов (обнаружено при добавлении bootstrapSession=false ниже).
  cleanup();
  vi.unstubAllGlobals();
  vi.useRealTimers();
});

// ── (e) Монтирование — как контекст бутстрапится без явного login() ──────────
describe('монтирование — бутстрап существующей сессии', () => {
  it('без Telegram initData шлёт POST /api/auth/refresh (httpOnly-кука) и авторизует при успехе', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'cookie-tok', expiresIn: 900 }));

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/refresh'),
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
    expect(result.current.accessToken).toBe('cookie-tok');
    expect(result.current.isAuthenticated).toBe(true);
  });

  it('с Telegram initData шлёт POST /api/auth/telegram/webapp и не трогает /api/auth/refresh', async () => {
    (window as unknown as TelegramWindow).Telegram = { WebApp: { initData: 'query_id=AAA&user=%7B%7D' } };
    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'tg-tok', expiresIn: 900 }));

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/telegram/webapp'),
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
    expect(fetchMock).not.toHaveBeenCalledWith(expect.stringContaining('/api/auth/refresh'), expect.anything());
    expect(result.current.accessToken).toBe('tg-tok');
  });

  it('вход на сайт из MAX с незнакомой личностью: ждём ответа, чужую куку не поднимаем; токен вопрос снимает', async () => {
    (window as unknown as TelegramWindow).Telegram = { WebApp: { initData: 'query_id=AAA&user=%7B%7D' } };
    fetchMock.mockResolvedValue(jsonResponse(409, { reason: 'first_login' }));

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.firstLogin).toBe(true);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    act(() => { result.current.setAccessToken('new-tok', 900); });
    expect(result.current.firstLogin).toBe(false);
  });

  it('без сессии нигде (refresh 401) остаётся неавторизованным, isLoading снимается', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));

    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(result.current.accessToken).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });
});

// ── (a) login — setAccessToken сохраняет токен ────────────────────────────────
describe('setAccessToken — логин', () => {
  it('сохраняет accessToken и переводит isAuthenticated в true', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {})); // на mount сессии нет
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    expect(result.current.isAuthenticated).toBe(false);

    act(() => { result.current.setAccessToken('login-tok', 900); });

    expect(result.current.accessToken).toBe('login-tok');
    expect(result.current.isAuthenticated).toBe(true);
  });
});

// ── (b) проактивный refresh — таймер expiresIn-60s ────────────────────────────
describe('проактивный refresh (scheduleRefresh)', () => {
  it('срабатывает ровно за 60с до истечения токена и подменяет accessToken на новый', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    vi.useFakeTimers();
    act(() => { result.current.setAccessToken('first-tok', 900); }); // delay = (900-60)*1000 = 840000ms
    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'refreshed-tok', expiresIn: 900 }));

    // За 1мс до срабатывания — токен ещё старый.
    await act(async () => { await vi.advanceTimersByTimeAsync(839999); });
    expect(result.current.accessToken).toBe('first-tok');

    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/refresh'),
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
    expect(result.current.accessToken).toBe('refreshed-tok');
  });

  it('задержка не уходит ниже пола в 5с, даже если expiresIn совсем маленький', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    vi.useFakeTimers();
    act(() => { result.current.setAccessToken('short-tok', 30); }); // (30-60)*1000 < 0 -> clamp к 5000мс
    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'renewed', expiresIn: 900 }));

    await act(async () => { await vi.advanceTimersByTimeAsync(4999); });
    expect(result.current.accessToken).toBe('short-tok');

    await act(async () => { await vi.advanceTimersByTimeAsync(1); });
    expect(result.current.accessToken).toBe('renewed');
  });

  it('успешный refresh перепланирует следующий таймер на новый expiresIn', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    vi.useFakeTimers();
    act(() => { result.current.setAccessToken('tok-1', 120); }); // delay1 = 60000ms
    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'tok-2', expiresIn: 120 })); // delay2 = 60000ms

    await act(async () => { await vi.advanceTimersByTimeAsync(60000); });
    expect(result.current.accessToken).toBe('tok-2');

    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'tok-3', expiresIn: 120 }));
    await act(async () => { await vi.advanceTimersByTimeAsync(60000); });
    expect(result.current.accessToken).toBe('tok-3');
  });
});

// ── (c) провал refresh — реальное поведение, не предположение ────────────────
describe('провал проактивного refresh', () => {
  it('явный 401 логаутит — accessToken очищается', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    vi.useFakeTimers();
    act(() => { result.current.setAccessToken('will-expire', 900); });
    fetchMock.mockResolvedValue(jsonResponse(401, {})); // refresh-кука отозвана/истекла

    await act(async () => { await vi.advanceTimersByTimeAsync(840000); });

    expect(result.current.accessToken).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('сетевая ошибка (fetch бросает) НЕ очищает accessToken — clearOnFailure срабатывает только на 401', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    vi.useFakeTimers();
    act(() => { result.current.setAccessToken('still-valid', 900); });
    fetchMock.mockRejectedValue(new Error('network down'));

    await act(async () => { await vi.advanceTimersByTimeAsync(840000); });

    // Сетевая ошибка ловится внутри refreshSession.ts (attemptOnce) и
    // классифицируется как временная — accessToken старый (возможно уже
    // просроченный) остаётся в стейте, доRefresh() просто вернул false.
    expect(result.current.accessToken).toBe('still-valid');
  });
});

// ── Регресс «постоянно нужно логиниться заново» (диагностика 2026-08-21) ─────
// 401/403 → сессия мертва; сеть/5xx/429 → сессия жива, authError='transient',
// LoginScreen/редирект не показываются, а цепочка ретраев не обрывается.
describe('authError — сеть/5xx не считается «сессии нет»', () => {
  it('500 на refresh не трогает accessToken и выставляет authError=\'transient\'', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    vi.useFakeTimers();
    act(() => { result.current.setAccessToken('still-valid', 900); });
    fetchMock.mockResolvedValue(jsonResponse(500, {}));

    await act(async () => { await vi.advanceTimersByTimeAsync(840000); });
    // Ретраи внутри refreshSession.ts (500мс+1500мс) укладываются в запас до
    // следующего адванса ниже — здесь важно только то, что сессия не умерла.
    await act(async () => { await vi.advanceTimersByTimeAsync(5000); });

    expect(result.current.accessToken).toBe('still-valid');
    expect(result.current.isAuthenticated).toBe(true);
    expect(result.current.authError).toBe('transient');
  });

  it('403 — та же смерть сессии, что 401 (не только код 401)', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    vi.useFakeTimers();
    act(() => { result.current.setAccessToken('will-expire', 900); });
    fetchMock.mockResolvedValue(jsonResponse(403, {}));

    await act(async () => { await vi.advanceTimersByTimeAsync(840000); });

    expect(result.current.accessToken).toBeNull();
    expect(result.current.authError).toBeNull();
  });

  it('ретрай-таймер продолжает цепочку сам — вторая попытка происходит без нового явного вызова', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    vi.useFakeTimers();
    act(() => { result.current.setAccessToken('will-recover', 900); });
    fetchMock.mockResolvedValue(jsonResponse(500, {}));
    // Проактивный таймер (840с) срабатывает, refreshSession ретраит и сдаётся
    // временной бедой — здесь ставится ретрай-таймер (пункт 3 диагностики).
    await act(async () => { await vi.advanceTimersByTimeAsync(840000 + 5000); });
    expect(result.current.authError).toBe('transient');

    // Сеть «починилась»: следующий тик ретрай-таймера (первый шаг бэкоффа —
    // 30с, RETRY_TIMER_DELAYS_MS[0]) сам подхватывает и восстанавливает сессию
    // — без единого ручного вызова refreshToken().
    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'recovered', expiresIn: 900 }));
    await act(async () => { await vi.advanceTimersByTimeAsync(30000); });

    expect(result.current.accessToken).toBe('recovered');
    expect(result.current.authError).toBeNull();
  });
});

// ── online/visibilitychange — перевыпуск после сна устройства (2026-08-21, п.3) ─
describe('useAuthRetryOnFocus — перевыпуск по online/visibilitychange', () => {
  it('online при устаревшем токене вызывает refresh без ожидания следующего запроса', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => { result.current.setAccessToken('stale', 30); }); // 30с < EXPIRY_SKEW_MS(60с) — сразу «устарел»

    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'from-online', expiresIn: 900 }));
    act(() => { window.dispatchEvent(new Event('online')); });

    await waitFor(() => expect(result.current.accessToken).toBe('from-online'));
  });

  it('видимая вкладка (visibilitychange) при устаревшем токене тоже вызывает refresh', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => { result.current.setAccessToken('stale', 30); });

    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'from-visible', expiresIn: 900 }));
    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });

    await waitFor(() => expect(result.current.accessToken).toBe('from-visible'));
  });

  it('online при свежем токене НЕ делает лишний сетевой вызов', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => { result.current.setAccessToken('fresh', 900); }); // живёт 15 минут — далеко не «устарел»

    fetchMock.mockClear();
    act(() => { window.dispatchEvent(new Event('online')); });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.accessToken).toBe('fresh');
  });
});

// ── refreshToken() — прямой вызов (как из api.ts при 401 на обычном запросе) ─
describe('refreshToken() — прямой вызов', () => {
  it('успех обновляет accessToken и возвращает true', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'manual-tok', expiresIn: 900 }));
    let ok = false;
    await act(async () => { ok = await result.current.refreshToken(); });

    expect(ok).toBe(true);
    expect(result.current.accessToken).toBe('manual-tok');
  });

  it('провал (401) возвращает false и очищает accessToken', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => { result.current.setAccessToken('will-be-cleared', 900); });

    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    let ok = true;
    await act(async () => { ok = await result.current.refreshToken(); });

    expect(ok).toBe(false);
    expect(result.current.accessToken).toBeNull();
  });

  // Диагностика 2026-08-21, пункт 2: два параллельных refresh — это две
  // ротации ОДНОГО refresh-токена, сервер видит в этом кражу и отзывает всю
  // семью. refreshSession.ts делит параллельные вызовы одним промисом.
  it('два параллельных вызова делят один сетевой вызов (иначе сервер сочтёт это кражей refresh-токена)', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'shared-tok', expiresIn: 900 }));
    const refreshCallsBefore = fetchMock.mock.calls.length;
    let a = false;
    let b = false;
    await act(async () => {
      [a, b] = await Promise.all([result.current.refreshToken(), result.current.refreshToken()]);
    });

    expect(a).toBe(true);
    expect(b).toBe(true);
    expect(fetchMock.mock.calls.length - refreshCallsBefore).toBe(1);
  });
});

// ── (d) logout ────────────────────────────────────────────────────────────────
describe('logout', () => {
  it('очищает accessToken/isAuthenticated и шлёт POST /api/auth/logout', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => { result.current.setAccessToken('tok', 900); });

    fetchMock.mockResolvedValue(jsonResponse(200, {}));
    await act(async () => { await result.current.logout(); });

    expect(result.current.accessToken).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/logout'),
      expect.objectContaining({ method: 'POST', credentials: 'include' }),
    );
  });

  it('logout(true) добавляет ?all=true — разлогин со всех устройств', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    fetchMock.mockResolvedValue(jsonResponse(200, {}));
    await act(async () => { await result.current.logout(true); });

    expect(fetchMock).toHaveBeenCalledWith(expect.stringContaining('/api/auth/logout?all=true'), expect.anything());
  });

  it('сохраняет app_theme/cookie_consent в localStorage, остальное (клинические черновики) чистит; sessionStorage — целиком', async () => {
    localStorage.setItem('app_theme', 'dark');
    localStorage.setItem('cookie_consent', 'accepted');
    localStorage.setItem('some_clinical_draft', 'secret note');
    sessionStorage.setItem('temp', '1');

    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    fetchMock.mockResolvedValue(jsonResponse(200, {}));
    await act(async () => { await result.current.logout(); });

    expect(localStorage.getItem('app_theme')).toBe('dark');
    expect(localStorage.getItem('cookie_consent')).toBe('accepted');
    expect(localStorage.getItem('some_clinical_draft')).toBeNull();
    expect(sessionStorage.getItem('temp')).toBeNull();
  });

  it('завершает логаут даже если запрос на сервер упал (fetch throws)', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    act(() => { result.current.setAccessToken('tok', 900); });

    fetchMock.mockRejectedValue(new Error('offline'));
    await act(async () => { await result.current.logout(); });

    expect(result.current.accessToken).toBeNull();
  });

  it('отменяет запланированный проактивный refresh — после логаута таймер не стреляет', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const { result } = renderHook(() => useAuth(), { wrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    vi.useFakeTimers();
    act(() => { result.current.setAccessToken('tok', 900); });

    fetchMock.mockResolvedValue(jsonResponse(200, {}));
    await act(async () => { await result.current.logout(); });
    fetchMock.mockClear();

    await act(async () => { await vi.advanceTimersByTimeAsync(840000); });

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.accessToken).toBeNull();
  });
});

// ── Регрессия: вход через OAuth не должен ротировать свежую refresh-куку ─────
// Инцидент 2026-08-04: после входа Google из мини-аппа в браузере админу
// прилетал алерт refresh_token_reuse, и человек оставался без сессии.
// Причина — гонка: AuthCallback кладёт токен из редиректа и тут же уводит
// страницу на /app/ полным переходом, а бутстрап провайдера в этот момент
// успевал дёрнуть /api/auth/refresh. Сервер куку ротировал, ответ с новой
// уже никто не принял, мини-апп пришёл со старой — сервер счёл это кражей
// и отозвал всю семью токенов.
describe('бутстрап при уже выданном токене (OAuth-редирект)', () => {
  function TokenSetter() {
    const { setAccessToken } = useAuth();
    // Эффекты детей выполняются раньше эффектов родителя — ровно так же ведёт
    // себя AuthCallback внутри AuthProvider.
    useEffect(() => { setAccessToken('callback-tok', 900); }, [setAccessToken]);
    return null;
  }

  it('токен положен ребёнком до бутстрапа — refresh-кука не трогается', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'rotated', expiresIn: 900 }));
    let seen: ReturnType<typeof useAuth> | null = null;
    function Probe() { seen = useAuth(); return null; }

    render(<AuthProvider><TokenSetter /><Probe /></AuthProvider>);

    await waitFor(() => expect(seen!.isLoading).toBe(false));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(seen!.accessToken).toBe('callback-tok');
  });

  it('токена нет — бутстрап работает как раньше и поднимает сессию по куке', async () => {
    fetchMock.mockResolvedValue(jsonResponse(200, { accessToken: 'cookie-tok', expiresIn: 900 }));
    let seen: ReturnType<typeof useAuth> | null = null;
    function Probe() { seen = useAuth(); return null; }

    render(<AuthProvider><Probe /></AuthProvider>);

    await waitFor(() => expect(seen!.isLoading).toBe(false));
    expect(fetchMock).toHaveBeenCalledWith(
      expect.stringContaining('/api/auth/refresh'),
      expect.anything(),
    );
    expect(seen!.accessToken).toBe('cookie-tok');
  });
});

// ── bootstrapSession=false (визитка kotlarewski.gr) ──────────────────────────
// #497 сузил visitka до allow-list статики: фоновый refresh на mount 301-ился
// бы на schemehappens.ru (CORS) и ретраился бы вечным бэкоффом. На визитке
// логина нет вовсе — AuthProvider обязан не бутстрапить сессию.
describe('bootstrapSession=false (визитка kotlarewski.gr)', () => {
  function noBootstrapWrapper({ children }: { children: ReactNode }) {
    return <AuthProvider bootstrapSession={false}>{children}</AuthProvider>;
  }

  it('не дёргает fetch на mount — isLoading снимается, isAuthenticated остаётся false', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper: noBootstrapWrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));

    expect(fetchMock).not.toHaveBeenCalled();
    expect(result.current.accessToken).toBeNull();
    expect(result.current.isAuthenticated).toBe(false);
  });

  it('visibilitychange (вкладка видима) тоже не дёргает fetch — useAuthRetryOnFocus.isStale всегда false', async () => {
    const { result } = renderHook(() => useAuth(), { wrapper: noBootstrapWrapper });
    await waitFor(() => expect(result.current.isLoading).toBe(false));
    fetchMock.mockClear();

    Object.defineProperty(document, 'visibilityState', { configurable: true, get: () => 'visible' });
    act(() => { document.dispatchEvent(new Event('visibilitychange')); });

    expect(fetchMock).not.toHaveBeenCalled();
  });

  // Контроль: с дефолтным bootstrapSession (true) mount-рефреш ВЫЗЫВАЕТСЯ —
  // уже покрыто первым тестом в «монтирование — бутстрап существующей сессии»
  // выше («без Telegram initData шлёт POST /api/auth/refresh…»), не дублируем.
});

// ── useAuth() вне AuthProvider ───────────────────────────────────────────────
describe('useAuth вне AuthProvider', () => {
  it('бросает понятную ошибку вместо тихого undefined', () => {
    expect(() => renderHook(() => useAuth())).toThrow('useAuth must be used within AuthProvider');
  });
});
