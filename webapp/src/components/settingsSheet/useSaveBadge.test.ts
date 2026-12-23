// @vitest-environment jsdom
// QA 2026-11, М3: после ошибки сохранения бейдж на исчезновении мигал зелёным
// «Сохранено ✓» — вид зависел от флага ошибки, который гас раньше видимости.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { renderHook, act, cleanup } from '@testing-library/react';
import { useSaveBadge } from './useSaveBadge';
import { FLASH_ERR_MS } from '../../../../shared/src/hooks/useTimedFlag';

afterEach(() => {
  cleanup();
  vi.useRealTimers();
});

describe('useSaveBadge', () => {
  it('ошибка: видна «err» и гаснет, оставаясь «err», — без зелёного кадра', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useSaveBadge());
    act(() => result.current.flashError());
    expect(result.current).toMatchObject({ visible: true, outcome: 'err' });
    act(() => {
      vi.advanceTimersByTime(FLASH_ERR_MS - 1);
    });
    expect(result.current.visible).toBe(true); // ошибку надо успеть прочесть
    act(() => {
      vi.advanceTimersByTime(1);
    });
    expect(result.current).toMatchObject({ visible: false, outcome: 'err' });
  });

  it('последний исход побеждает: ошибка, затем успех — «ok»', () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useSaveBadge());
    act(() => result.current.flashError());
    act(() => result.current.flashSaved());
    expect(result.current).toMatchObject({ visible: true, outcome: 'ok' });
  });

  it('повторный тот же исход — новый shot, чтобы диктор озвучил заново', () => {
    const { result } = renderHook(() => useSaveBadge());
    act(() => result.current.flashSaved());
    const first = result.current.shot;
    act(() => result.current.flashSaved());
    expect(result.current.shot).toBeGreaterThan(first);
  });
});
