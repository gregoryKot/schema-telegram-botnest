// @vitest-environment jsdom
// runQuickAction — единственный вход «+» и ⌘K: трекер идёт своим флагом,
// оверлейные действия — через quickAction, инструменты (вне «плюса») игнорируются.
import { describe, it, expect } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useOverlays } from './useOverlays';

describe('useOverlays.runQuickAction', () => {
  it('tracker открывает оверлей трекера без выбранной потребности', () => {
    const { result } = renderHook(() => useOverlays());
    act(() => result.current.setTrackerNeedId('safety'));
    act(() => result.current.runQuickAction('tracker'));
    expect(result.current.showTrackerOverlay).toBe(true);
    expect(result.current.trackerNeedId).toBeNull();
    expect(result.current.quickAction).toBeNull();
  });

  it('openTracker с id открывает трекер сразу на потребности, без id — на общем виде', () => {
    const { result } = renderHook(() => useOverlays());
    act(() => result.current.openTracker('play'));
    expect(result.current.showTrackerOverlay).toBe(true);
    expect(result.current.trackerNeedId).toBe('play');
    act(() => result.current.openTracker());
    expect(result.current.trackerNeedId).toBeNull();
  });

  it('оверлейное действие попадает в quickAction', () => {
    const { result } = renderHook(() => useOverlays());
    act(() => result.current.runQuickAction('diary_mode'));
    expect(result.current.quickAction).toBe('diary_mode');
    expect(result.current.showTrackerOverlay).toBe(false);
  });

  it('действие «Инструментов» ничего не открывает', () => {
    const { result } = renderHook(() => useOverlays());
    act(() => result.current.runQuickAction('belief_check'));
    expect(result.current.quickAction).toBeNull();
    expect(result.current.showTrackerOverlay).toBe(false);
  });

  it('openSchema выставляет вкладку, подсветку и автозапуск теста', () => {
    const { result } = renderHook(() => useOverlays());
    act(() => result.current.openSchema({ startTest: true, tab: 'modes', highlight: 'x' }));
    expect(result.current.showSchemaInfo).toBe(true);
    expect(result.current.schemaAutoStartTest).toBe(true);
    expect(result.current.schemaInitialTab).toBe('modes');
    expect(result.current.schemaHighlight).toBe('x');
    act(() => result.current.openSchema());
    expect(result.current.schemaInitialTab).toBe('needs');
    expect(result.current.schemaAutoStartTest).toBe(false);
  });
});

describe('useOverlays — вход из трекера и уведомлений', () => {
  it('openCase несёт потребность; «+» после этого открывает разбор без неё', () => {
    const { result } = renderHook(() => useOverlays());
    act(() => result.current.openCase('play'));
    expect([result.current.quickAction, result.current.caseNeedId]).toEqual(['case', 'play']);
    act(() => result.current.runQuickAction('case'));
    expect(result.current.caseNeedId).toBeUndefined();
  });

  it('openWeek — история на «Неделе»; закрытие возвращает «День»', () => {
    const { result } = renderHook(() => useOverlays());
    act(() => { result.current.openWeek(); result.current.setHistoryDate('2026-01-01'); });
    expect([result.current.showTracker, result.current.trackerTab, result.current.historyView]).toEqual([true, 'history', 'week']);
    act(() => result.current.closeHistory());
    expect([result.current.showTracker, result.current.trackerTab, result.current.historyView]).toEqual([false, 'today', 'day']);
    expect(result.current.historyDate).toBeUndefined();
  });
});
