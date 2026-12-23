// @vitest-environment jsdom
// Таймаут слияния: кнопка отпускается, а текст говорит, что объединение могло пройти.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook } from '@testing-library/react';
import { useMergeConfirm } from './useMergeConfirm';

vi.mock('react-router-dom', () => ({ useNavigate: () => vi.fn() }));
vi.mock('../../auth/authContext', () => ({ useAuth: () => ({ accessToken: 't', setAccessToken: vi.fn() }) }));

afterEach(() => { cleanup(); vi.unstubAllGlobals(); });

describe('useMergeConfirm — таймаут', () => {
  it('busy снимается, ошибка предлагает проверить «Аккаунт»', async () => {
    vi.stubGlobal('fetch', vi.fn().mockRejectedValue(new DOMException('aborted', 'AbortError')));
    const { result } = renderHook(() => useMergeConfirm('tok'));
    await act(() => result.current.confirm());
    expect(result.current.busy).toBe(false);
    expect(result.current.error).toMatch(/могло уже пройти/);
  });
});
