// @vitest-environment jsdom
// Вход в приложении через открытый кабинет: код вводят в «Аккаунте» (/auth/confirm без кода в адресе).
// Последний блок — сквозной: приложение и кабинет ходят в одну фейковую очередь билетов.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import { AuthContext, type AuthState } from '../../auth/authContext';
import { peekReturnTo } from '../../auth/returnTo';
import { AuthConfirmPage } from '../AuthConfirmPage';
import { LoginProviderButtons } from '../login/LoginProviderButtons';
import { trackConfirmOpen, trackConfirmResult } from './loginConfirmTracking';

vi.mock('./loginConfirmTracking', () => ({ trackConfirmOpen: vi.fn(), trackConfirmResult: vi.fn() }));
vi.mock('../../api', async (orig) => ({ ...(await orig<Record<string, unknown>>()), reportClientError: vi.fn() }));

const CODE = 'K7M2QX94';
const reply = (status: number, body: unknown = {}) =>
  ({ ok: status < 300, status, json: () => Promise.resolve(body) }) as unknown as Response;
const PREVIEW = { deviceLabel: 'iPhone', createdAt: '2026-12-29T11:02:00.000Z' };

type Handler = (body: { code?: string; deviceCode?: string }) => Response | Promise<Response>;
let routes: Record<string, Handler>;
let calls: string[];

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.mocked(trackConfirmOpen).mockClear();
  vi.mocked(trackConfirmResult).mockClear();
  calls = [];
  routes = {
    'login-preview': () => reply(200, PREVIEW),
    'confirm-login': () => reply(200, { ok: true }),
    'deny-login': () => reply(200, { ok: true }),
  };
  vi.stubGlobal('fetch', vi.fn(async (url: string, init?: RequestInit) => {
    const path = String(url).split('/').at(-1)!;
    calls.push(path);
    return routes[path](JSON.parse((init?.body as string) ?? '{}'));
  }));
});
afterEach(() => { cleanup(); vi.unstubAllGlobals(); vi.useRealTimers(); });

const auth = (over: Partial<AuthState> = {}): AuthState => ({
  accessToken: 'own', isLoading: false, isAuthenticated: true, authError: null,
  setAccessToken: vi.fn(), getAccessToken: () => 'own', logout: vi.fn(), refreshToken: vi.fn(() => Promise.resolve(true)), ...over,
});
const cabinet = (value = auth()) => (
  <MemoryRouter initialEntries={['/auth/confirm']}>
    <AuthContext.Provider value={value}>
      <Routes>
        <Route path="/auth/confirm" element={<AuthConfirmPage />} />
        <Route path="/login" element={<div>login-page</div>} />
      </Routes>
    </AuthContext.Provider>
  </MemoryRouter>
);
const type = (value = CODE) => fireEvent.change(screen.getByLabelText('Код из приложения'), { target: { value } });
const YES = { name: 'Да, это я — впустить' };

describe('код из приложения в кабинете', () => {
  it('без устройства подтвердить нечем; с кодом видно, кто просит, и предостережение; вход — только по нажатию', async () => {
    render(cabinet());
    expect(screen.queryByRole('button', YES)).toBeNull();
    type('K7M2');
    expect(calls).toEqual([]); // неполный код серверу не уходит
    type('k7m2-qx94');
    const yes = await screen.findByRole('button', YES);
    expect(screen.getByText('iPhone')).toBeTruthy();
    expect(screen.getByText(/это чужой вход/i)).toBeTruthy();
    expect(calls).toEqual(['login-preview']);
    fireEvent.click(yes);
    expect(await screen.findByText(/подтверждён/)).toBeTruthy();
    expect(calls).toEqual(['login-preview', 'confirm-login']);
    expect(trackConfirmOpen).toHaveBeenCalledWith('cabinet');
    expect(trackConfirmResult).toHaveBeenCalledWith('confirmed');
  });

  it('неверный код — ошибка у поля, кнопки «впустить» нет, поле остаётся', async () => {
    routes['login-preview'] = () => reply(404);
    render(cabinet());
    type();
    expect((await screen.findByRole('alert')).textContent).toContain('Код не подошёл');
    expect(screen.queryByRole('button', YES)).toBeNull();
    expect(screen.getByLabelText('Код из приложения')).toBeTruthy();
  });

  it('код истёк между показом и нажатием — тот же ответ, а не «подтверждён»', async () => {
    routes['confirm-login'] = () => reply(200, { ok: false });
    render(cabinet());
    type();
    fireEvent.click(await screen.findByRole('button', YES));
    expect((await screen.findByRole('alert')).textContent).toContain('Вход не подтвердился');
    expect(trackConfirmResult).not.toHaveBeenCalledWith('confirmed');
  });

  it.each([429, 500])('сервер ответил %i на подтверждение — повтор, а не «код не подошёл»', async (status) => {
    routes['confirm-login'] = () => reply(status);
    render(cabinet());
    type();
    fireEvent.click(await screen.findByRole('button', YES));
    expect((await screen.findByRole('alert')).textContent).toMatch(/Сервер.не.ответил/);
    expect(trackConfirmResult).not.toHaveBeenCalledWith('notfound');
  });

  it('«Это не я» гасит билет', async () => {
    render(cabinet());
    type();
    fireEvent.click(await screen.findByRole('button', { name: 'Это не я' }));
    expect(await screen.findByText(/никто не/)).toBeTruthy();
    expect(calls).toEqual(['login-preview', 'deny-login']);
  });

  it('нет сети — подтвердить нельзя, «Повторить» спрашивает тот же код заново', async () => {
    routes['login-preview'] = () => Promise.reject(new TypeError('offline'));
    render(cabinet());
    type();
    expect((await screen.findByRole('alert')).textContent).toMatch(/Не.получилось проверить код/);
    expect(screen.queryByRole('button', YES)).toBeNull();
    routes['login-preview'] = () => reply(200, PREVIEW);
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByRole('button', YES)).toBeTruthy();
  });

  it('лимит попыток назван своими словами', async () => {
    routes['login-preview'] = () => reply(429);
    render(cabinet());
    type();
    expect((await screen.findByRole('alert')).textContent).toMatch(/Попыток было слишком много/);
  });

  it('гость уходит на вход и вернётся сюда же', async () => {
    render(cabinet(auth({ isAuthenticated: false, accessToken: null })));
    expect(await screen.findByText('login-page')).toBeTruthy();
    expect(peekReturnTo()).toBe('/auth/confirm');
  });
});

describe('сквозной путь: подтвердил в кабинете → вошёл в приложении', () => {
  it('код с экрана приложения, введённый в кабинете, отдаёт приложению сессию этого аккаунта', async () => {
    vi.useFakeTimers({ shouldAdvanceTime: true });
    vi.stubGlobal('matchMedia', vi.fn((q: string) => ({ matches: q === '(display-mode: standalone)' })));
    const tickets = new Map<string, { code: string; owner: string | null }>();
    let n = 0;
    routes = {
      start: () => {
        n += 1;
        const [deviceCode, code] = [`device-${n}`, `K7M2QX9${n + 1}`];
        tickets.set(deviceCode, { code, owner: null });
        return reply(200, { deviceCode, userCode: code, expiresIn: 300, interval: 1 });
      },
      poll: ({ deviceCode }) => {
        const owner = tickets.get(deviceCode!)?.owner;
        return reply(200, owner ? { status: 'linked', accessToken: `session-of-${owner}`, expiresIn: 900 } : { status: 'pending' });
      },
      'login-preview': ({ code }) => ([...tickets.values()].some((t) => t.code === code) ? reply(200, PREVIEW) : reply(404)),
      'confirm-login': ({ code }) => {
        const ticket = [...tickets.values()].find((t) => t.code === code);
        if (ticket) ticket.owner = 'cabinet-user';
        return reply(200, { ok: !!ticket });
      },
    };
    const onSession = vi.fn();
    const app = render(<LoginProviderButtons onSession={onSession} />);
    await waitFor(() => expect((screen.getByRole('button', { name: /открытый кабинет/ }) as HTMLButtonElement).disabled).toBe(false));
    fireEvent.click(screen.getByRole('button', { name: /открытый кабинет/ }));
    const shown = await waitFor(() => {
      const el = app.container.querySelector('.al-cab .al-code');
      expect(el).toBeTruthy();
      return el!.textContent!;
    });

    render(cabinet());
    type(shown);
    fireEvent.click(await screen.findByRole('button', YES));
    await screen.findByText(/подтверждён/);
    await act(async () => { await vi.advanceTimersByTimeAsync(3000); });
    expect(onSession).toHaveBeenCalledWith('session-of-cabinet-user', 900);
  });
});

// Адрес печатает экран приложения (CabinetLogin): маршрут обязан быть и в SPA, и у сервера (иначе 404).
describe('короткий адрес /code', () => {
  it('экран приложения, маршрут SPA и список сервера говорят об одном адресе', async () => {
    const { readFileSync } = await import('node:fs');
    const read = (path: string) => readFileSync(path, 'utf8');
    expect(read('src/pages/login/CabinetLogin.tsx')).toContain('schemehappens.ru/code');
    expect(read('src/App.tsx')).toMatch(/path: '\/code',\s+element: <Navigate to="\/auth\/confirm"/);
    expect(read('../src/infra/spa-not-found.ts')).toContain("'/code',");
  });
});
