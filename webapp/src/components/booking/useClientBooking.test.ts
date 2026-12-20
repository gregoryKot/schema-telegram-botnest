// @vitest-environment jsdom
// Кнопка «Записаться на сессию» в карточке терапевта зависит от overview:
// разовый сбой GET /api/client-booking не должен её прятать.
import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';

vi.mock('../../api', () => ({ api: { getClientBooking: vi.fn() } }));
import { api } from '../../api';
import { useClientBooking } from './useClientBooking';

const getClientBooking = api.getClientBooking as unknown as ReturnType<typeof vi.fn>;
const OVERVIEW = { eligible: true, upcoming: [] };

describe('useClientBooking', () => {
  it('разовый сбой — повтор приносит overview, кнопка записи не пропадает', async () => {
    getClientBooking.mockRejectedValueOnce(new Error('502')).mockResolvedValue(OVERVIEW);
    const { result } = renderHook(() => useClientBooking());
    await waitFor(() => expect(result.current.overview).toEqual(OVERVIEW), { timeout: 3000 });
    expect(getClientBooking).toHaveBeenCalledTimes(2);
  });
});
