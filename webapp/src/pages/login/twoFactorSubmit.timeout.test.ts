// @vitest-environment jsdom
// Зависшая сеть на входе: запрос обрывается по таймауту, а не крутит кнопку вечно.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { REQUEST_TIMEOUT_MS } from '../../../../shared/src/api/fetchWithTimeout';
import { SERVER_DOWN_TEXT } from '../../../../shared/src/api/humanizeError';
import { submitTwoFactorCode } from './twoFactorSubmit';

afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); });

describe('submitTwoFactorCode — таймаут', () => {
  it('сервер молчит: после потолка ожидания приходит понятная ошибка', async () => {
    vi.useFakeTimers();
    vi.stubGlobal('fetch', vi.fn((_url: string, init: RequestInit) => new Promise((_resolve, reject) => {
      init.signal?.addEventListener('abort', () => reject(new DOMException('aborted', 'AbortError')));
    })));
    const outcome = submitTwoFactorCode('', 'challenge', '123456');
    await vi.advanceTimersByTimeAsync(REQUEST_TIMEOUT_MS);
    await expect(outcome).resolves.toEqual({ kind: 'error', message: SERVER_DOWN_TEXT });
  });
});
