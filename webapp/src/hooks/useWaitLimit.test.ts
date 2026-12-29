// @vitest-environment jsdom
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useWaitLimit } from './useWaitLimit';

describe('useWaitLimit', () => {
  beforeEach(() => { vi.useFakeTimers(); });
  afterEach(() => { vi.useRealTimers(); });
  const open = () => renderHook(({ pending }) => useWaitLimit(pending), { initialProps: { pending: true } });

  it('ответ пришёл — ожидание кончилось и не возвращается', () => {
    const h = open();
    expect(h.result.current).toBe(true);
    h.rerender({ pending: false });
    expect(h.result.current).toBe(false);
    h.rerender({ pending: true });
    expect(h.result.current).toBe(false);
  });

  it('ответа нет — полторы секунды, не дольше', () => {
    const h = open();
    act(() => { vi.advanceTimersByTime(1499); });
    expect(h.result.current).toBe(true);
    act(() => { vi.advanceTimersByTime(1); });
    expect(h.result.current).toBe(false);
  });
});
