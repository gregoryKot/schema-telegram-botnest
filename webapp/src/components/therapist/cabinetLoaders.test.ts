// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, act, waitFor } from '@testing-library/react';

const api = vi.hoisted(() => ({
  getTherapyClientData: vi.fn(), getTherapyClients: vi.fn(), getPlanWork: vi.fn(), listCustomModes: vi.fn(),
}));
const report = vi.hoisted(() => vi.fn());
vi.mock('../../api', () => ({ api, reportClientError: report }));

import { useClientChildhood } from '../modeMap/useClientChildhood';
import { useTherapyClientList } from './useTherapyClientList';
import { useCustomModeNames } from './useCustomModeNames';
import { usePlanWork } from './plan/usePlanWork';

beforeEach(() => vi.resetAllMocks());

describe('загрузчики кабинета', () => {
  it('колесо детства: загрузка → сбой → повтор → оценки; без клиента idle', async () => {
    api.getTherapyClientData.mockRejectedValueOnce(new Error('x')).mockResolvedValue({ childhoodRatings: { play: 3 } });
    const { result } = renderHook(() => useClientChildhood('c1'));
    expect(result.current.state.status).toBe('loading');
    await waitFor(() => expect(result.current.state.status).toBe('error'));
    act(() => result.current.retry());
    expect(result.current.state.status).toBe('loading');
    await waitFor(() => expect(result.current.state).toEqual({ status: 'ready', ratings: { play: 3 } }));
    expect(renderHook(() => useClientChildhood(undefined)).result.current.state.status).toBe('idle');
  });

  it('список клиентов: undefined, пока грузится; null при сбое; skip не запрашивает', async () => {
    api.getTherapyClients.mockRejectedValue(new Error('x'));
    const { result } = renderHook(() => useTherapyClientList());
    expect(result.current).toBeUndefined();
    await waitFor(() => expect(result.current).toBeNull());
    api.getTherapyClients.mockClear();
    expect(renderHook(() => useTherapyClientList(true)).result.current).toBeUndefined();
    expect(api.getTherapyClients).not.toHaveBeenCalled();
  });

  it('свои режимы: не нужны — без запроса; сбой — пусто и отчёт', async () => {
    api.listCustomModes.mockRejectedValue(new Error('x'));
    const { result, rerender } = renderHook(({ needed }) => useCustomModeNames(needed), { initialProps: { needed: false } });
    expect(api.listCustomModes).not.toHaveBeenCalled();
    rerender({ needed: true });
    await waitFor(() => expect(report).toHaveBeenCalledTimes(1));
    expect(result.current).toEqual([]);
  });

  it('работа по плану: чужие строки не видны после смены клиента', async () => {
    api.getPlanWork.mockResolvedValueOnce({ entries: [{ date: '2026-01-02', planItemIds: [5] }] })
      .mockReturnValue(new Promise(() => {}));
    const { result, rerender } = renderHook(({ id }) => usePlanWork(id), { initialProps: { id: 'a' } });
    await waitFor(() => expect(result.current.size).toBe(1));
    rerender({ id: 'b' });
    expect(result.current.size).toBe(0);
  });
});
