// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, renderHook, waitFor } from '@testing-library/react';
import { useActiveSchemaIds } from './useActiveSchemaIds';

const getProfile = vi.fn();
vi.mock('../../../api', () => ({ api: { getProfile: () => getProfile() } }));
afterEach(() => { cleanup(); getProfile.mockReset(); });

describe('useActiveSchemaIds', () => {
  it('выбор схемы не нужен — профиль не грузится', () => {
    const { result } = renderHook(() => useActiveSchemaIds(false));
    expect(result.current).toBeUndefined();
    expect(getProfile).not.toHaveBeenCalled();
  });

  it('сбой профиля — пустой список: показываем все схемы', async () => {
    getProfile.mockRejectedValue(new Error('net'));
    const { result } = renderHook(() => useActiveSchemaIds(true));
    await waitFor(() => expect(result.current).toEqual([]));
  });
});
