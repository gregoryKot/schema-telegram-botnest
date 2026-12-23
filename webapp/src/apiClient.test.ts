// @vitest-environment jsdom
// apiClient.ts — HTTP-инфраструктура сайта.
// Диагностика «постоянно нужно логиниться заново» (2026-08-21,
// пункт 4): раньше на 401 сайт просто бросал ошибку, здесь фиксируем
// authedFetch напрямую (api.test.ts проверяет то же поведение через
// доменные методы api.*, этот файл — саму транспортную обёртку).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import {
  authedFetch,
  get,
  post,
  ApiError,
  setTokenProvider,
  setRefreshHandler,
} from './apiClient';

function jsonResponse(status: number, body: unknown): Response {
  return {
    ok: status >= 200 && status < 300,
    status,
    json: () => Promise.resolve(body),
    // readJsonBody читает тело через text() — мок отдаёт обе формы.
    text: () => Promise.resolve(body === undefined ? '' : JSON.stringify(body)),
  } as unknown as Response;
}

let fetchMock: ReturnType<typeof vi.fn>;

beforeEach(() => {
  fetchMock = vi.fn();
  vi.stubGlobal('fetch', fetchMock);
  setTokenProvider(() => null);
  setRefreshHandler(() => Promise.resolve(false));
});

afterEach(() => {
  vi.unstubAllGlobals();
});

describe('authedFetch', () => {
  it('refresh не удался (или не настроен) — 401 отдаётся как есть, один запрос', async () => {
    fetchMock.mockResolvedValue(jsonResponse(401, {}));
    const res = await authedFetch('/api/settings');
    expect(res.status).toBe(401);
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('успешный refresh повторяет запрос с новым токеном', async () => {
    let token = 'old';
    setTokenProvider(() => token);
    setRefreshHandler(() => {
      token = 'new';
      return Promise.resolve(true);
    });
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, {}))
      .mockResolvedValueOnce(jsonResponse(200, { ok: true }));

    const res = await authedFetch('/api/settings');
    expect(res.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    const [, retryInit] = fetchMock.mock.calls[1];
    expect((retryInit.headers as Record<string, string>).Authorization).toBe('Bearer new');
  });

  it('200 не трогает refresh-хэндлер вовсе', async () => {
    const refresh = vi.fn();
    setRefreshHandler(refresh);
    fetchMock.mockResolvedValue(jsonResponse(200, {}));
    await authedFetch('/api/settings');
    expect(refresh).not.toHaveBeenCalled();
  });

  it('get<T> пробрасывает данные после успешного retry', async () => {
    setRefreshHandler(() => Promise.resolve(true));
    fetchMock
      .mockResolvedValueOnce(jsonResponse(401, {}))
      .mockResolvedValueOnce(jsonResponse(200, { addressForm: 'vy' }));
    await expect(get('/api/settings')).resolves.toEqual({ addressForm: 'vy' });
  });
});

describe('ошибка POST несёт status, message и reason тела', () => {
  it('409 { message, reason } → ApiError со status и reason', async () => {
    fetchMock.mockResolvedValue(jsonResponse(409, { message: 'уже есть', reason: 'already_connected' }));
    const err = await post('/api/therapy/join', { code: 'X' }).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect(err).toMatchObject({ status: 409, message: 'уже есть', reason: 'already_connected' });
  });

  it('тело без reason — reason отсутствует, message по-прежнему из тела', async () => {
    fetchMock.mockResolvedValue(jsonResponse(404, { message: 'нет такого кода' }));
    const err = await post('/api/therapy/join', { code: 'X' }).catch((e: unknown) => e);
    expect(err).toMatchObject({ status: 404, message: 'нет такого кода' });
    expect((err as ApiError).reason).toBeUndefined();
  });
});

describe('ключ повтора создающего запроса', () => {
  const keys = () => fetchMock.mock.calls.map((c) => c[1].headers['Idempotency-Key']);

  it('таймаут → повтор того же тела уходит с тем же ключом, после успеха — с новым', async () => {
    fetchMock.mockRejectedValueOnce(new DOMException('aborted', 'AbortError')).mockResolvedValue(jsonResponse(201, {}));
    await expect(post('/api/letters', { text: 'п' })).rejects.toThrow();
    await post('/api/letters', { text: 'п' });
    await post('/api/letters', { text: 'п' });
    const [first, retry, next] = keys();
    expect(first).toMatch(/^[0-9a-f]{32}$/);
    expect(retry).toBe(first);
    expect(next).not.toBe(first);
  });

  it('409 (ключ занят другим аккаунтом) — следующая попытка с новым ключом', async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse(409, {})).mockResolvedValue(jsonResponse(201, {}));
    await expect(post('/api/letters', { text: '409' })).rejects.toThrow();
    await post('/api/letters', { text: '409' });
    expect(keys()[1]).not.toBe(keys()[0]);
  });

  it('повтор после перевыпуска сессии — с тем же ключом', async () => {
    setRefreshHandler(() => Promise.resolve(true));
    fetchMock.mockResolvedValueOnce(jsonResponse(401, {})).mockResolvedValue(jsonResponse(201, {}));
    await post('/api/letters', { text: 'после 401' });
    expect(keys()[1]).toBe(keys()[0]);
  });
});
