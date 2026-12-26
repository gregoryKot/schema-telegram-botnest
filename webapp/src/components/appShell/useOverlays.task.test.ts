// @vitest-environment jsdom
// Трекер и «колесо» рисует AppShell: задание доходит через useOverlays и не
// должно переехать в следующее обычное открытие.
import { describe, it, expect } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useOverlays } from './useOverlays';
import type { UserTask } from '../../api';

const task = { id: 3, type: 'tracker_streak' } as UserTask;

describe('useOverlays — задание у трекера и колеса', () => {
  it('закрытие сбрасывает задание, и обычное открытие идёт без него', () => {
    const { result } = renderHook(() => useOverlays());
    act(() => result.current.openTrackerTask(task));
    act(() => result.current.openChildhoodWheel(task));
    expect(result.current.trackerRun?.task).toBe(task);
    expect(result.current.wheelRun?.task).toBe(task);
    act(() => result.current.setShowTrackerOverlay(false));
    act(() => result.current.setShowChildhoodWheel(false));
    act(() => result.current.setShowTrackerOverlay(true));
    act(() => result.current.setShowChildhoodWheel(true));
    expect(result.current.trackerRun).toBeNull();
    expect(result.current.wheelRun).toBeNull();
  });

  it('openTracker из плиток сбрасывает задание', () => {
    const { result } = renderHook(() => useOverlays());
    act(() => result.current.openTrackerTask(task));
    act(() => result.current.openTracker());
    expect(result.current.trackerRun).toBeNull();
  });
});
