// @vitest-environment jsdom
// Таймаут подтверждения привязки: сервер мог объединить аккаунты — текст это говорит.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { act, cleanup, renderHook, waitFor } from '@testing-library/react';
import { APPROVE_TIMEOUT_TEXT, useLinkTicket } from './useLinkTicket';

const stepUp = vi.fn();
vi.mock('../../auth/authContext', () => ({ useAuth: () => ({ accessToken: 't' }) }));
vi.mock('../../components/stepUp/stepUpContext', () => ({ useStepUpFetch: () => stepUp }));
vi.mock('../../api', () => ({ reportClientError: vi.fn(), api: { trackEvent: vi.fn() } }));

afterEach(cleanup);

describe('useLinkTicket — таймаут approve', () => {
  it('кнопка отпускается, ошибка предупреждает об объединении', async () => {
    stepUp.mockResolvedValueOnce({ ok: true, status: 200, json: () => Promise.resolve({ provider: 'max', summary: {} }) });
    stepUp.mockRejectedValueOnce(new DOMException('aborted', 'AbortError'));
    const { result } = renderHook(() => useLinkTicket('ABCD'));
    await waitFor(() => expect(stepUp).toHaveBeenCalledTimes(1));
    await act(() => result.current.approve());
    expect(result.current.busy).toBeNull();
    expect(result.current.error).toBe(APPROVE_TIMEOUT_TEXT);
  });
});
