// @vitest-environment jsdom
// Бэкфилл прошлого дня: сбой — не пустая форма, а `failed` с отчётом; повтор приносит оценки.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, waitFor, act, render, screen, fireEvent, cleanup } from '@testing-library/react';
import { useBackfillRatings } from './useBackfillRatings';
import { BackfillGate } from './BackfillGate';

const { ratings, reportClientError } = vi.hoisted(() => ({ ratings: vi.fn(), reportClientError: vi.fn() }));
vi.mock('../../api', () => ({ api: { ratings }, reportClientError }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('useBackfillRatings', () => {
  it('сбой → failed и отчёт, повтор → оценки, правка ложится поверх', async () => {
    ratings.mockRejectedValueOnce(new Error('500')).mockResolvedValue({ autonomy: 4 });
    const { result } = renderHook(() => useBackfillRatings('2026-01-02'));
    await waitFor(() => expect(result.current.failed).toBe(true));
    expect(result.current.loading).toBe(false);
    expect(reportClientError).toHaveBeenCalledOnce();
    await act(() => result.current.retry());
    expect(result.current.failed).toBe(false);
    expect(result.current.ratings).toEqual({ autonomy: 4 });
    act(() => result.current.setRatings((r) => ({ ...r, limits: 2 })));
    expect(result.current.ratings).toEqual({ autonomy: 4, limits: 2 });
  });

  it('без даты — ни запроса, ни загрузки', () => {
    const { result } = renderHook(() => useBackfillRatings(undefined));
    expect(result.current.loading).toBe(false);
    expect(ratings).not.toHaveBeenCalled();
  });

  it('BackfillGate на сбое показывает ошибку с «Повторить»', () => {
    const onRetry = vi.fn();
    render(<BackfillGate failed onRetry={onRetry} onClose={() => {}} />);
    expect(screen.getByRole('alert').textContent).toMatch(/не.загрузились/);
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(onRetry).toHaveBeenCalledOnce();
  });
});
