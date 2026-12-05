// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, waitFor, cleanup } from '@testing-library/react';
import { useIsTherapist } from './useIsTherapist';

vi.mock('../../api', () => ({ api: { getProfile: vi.fn() }, reportClientError: vi.fn() }));
import { api } from '../../api';
const getProfile = api.getProfile as unknown as ReturnType<typeof vi.fn>;

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('useIsTherapist', () => {
  it('null до ответа, true для терапевта', async () => {
    getProfile.mockResolvedValue({ role: 'THERAPIST' });
    const { result } = renderHook(() => useIsTherapist());
    expect(result.current).toBeNull();
    await waitFor(() => expect(result.current).toBe(true));
  });
  it('клиент — false', async () => {
    getProfile.mockResolvedValue({ role: 'CLIENT' });
    const { result } = renderHook(() => useIsTherapist());
    await waitFor(() => expect(result.current).toBe(false));
  });
  it('сбой профиля — false: секция остаётся', async () => {
    getProfile.mockRejectedValue(new Error('x'));
    const { result } = renderHook(() => useIsTherapist());
    await waitFor(() => expect(result.current).toBe(false));
  });
});
