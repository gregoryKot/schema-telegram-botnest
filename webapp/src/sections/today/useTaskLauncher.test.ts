// @vitest-environment jsdom
// Запуск задания — общий для «Сегодня» и «Практики». Регрессия 2026-10-26
// (docs/INCIDENTS.md): «Сегодня» открывало настройки вместо упражнения.
import { describe, it, expect, vi } from 'vitest';
import { renderHook, act } from '@testing-library/react';
import { useTaskLauncher } from './useTaskLauncher';
import type { UserTask } from '../../api';

const task = (over: Partial<UserTask>): UserTask => ({
  id: 1, assignedBy: 9, type: 'custom', text: '', targetDays: null, needId: null,
  dueDate: null, done: null, completedAt: null, createdAt: '2026-10-01T00:00:00Z', ...over,
});

function setup() {
  const deps = { onOpenTracker: vi.fn(), onOpenChildhoodWheel: vi.fn(), onTaskDone: vi.fn(() => Promise.resolve(true)) };
  const { result } = renderHook(() => useTaskLauncher(deps));
  return { deps, result };
}

describe('useTaskLauncher', () => {
  it('упражнение задания открывается, сохранение закрывает именно это задание', () => {
    const { deps, result } = setup();
    act(() => result.current.openTask(task({ id: 4, type: 'safe_place' })));
    expect(result.current.open).toEqual({ ex: 'safe' });
    act(() => result.current.complete());
    expect(deps.onTaskDone).toHaveBeenCalledWith(4);
    // Повторное сохранение на том же экране не закрывает задание второй раз.
    act(() => result.current.complete());
    expect(deps.onTaskDone).toHaveBeenCalledTimes(1);
  });

  it('карточки схемы и режима — с id из задания, «Разобрать по шагам» — поток flashcard', () => {
    const { result } = setup();
    act(() => result.current.openTask(task({ type: 'mode_intro', text: 'vulnerable_child' })));
    expect(result.current.open).toEqual({ ex: 'mode', id: 'vulnerable_child' });
    act(() => result.current.openTask(task({ type: 'flashcard', text: 'Разобрать сложную ситуацию по шагам' })));
    expect(result.current.open).toEqual({ ex: 'flashcard' });
  });

  it('серии открывают трекер с заданием и дневник листом; сохранением с клиента не закрываются', () => {
    const { deps, result } = setup();
    act(() => result.current.openTask(task({ id: 2, type: 'tracker_streak' })));
    expect(deps.onOpenTracker).toHaveBeenCalledWith(expect.objectContaining({ id: 2 }));
    act(() => result.current.openTask(task({ id: 3, type: 'diary_streak' })));
    expect(result.current.open).toEqual({ ex: 'diary', tag: undefined });
    act(() => result.current.complete());
    expect(deps.onTaskDone).not.toHaveBeenCalled();
    act(() => result.current.openTask(task({ id: 4, type: 'mode_diary' })));
    expect(result.current.open).toEqual({ ex: 'diary', tag: 'mode' });
    act(() => result.current.openTask(task({ id: 7, type: 'schema_diary' })));
    expect(result.current.open).toEqual({ ex: 'diary', tag: 'schema' });
  });

  it('отметка: ждём → принято; отказ виден и повторяется', async () => {
    const { deps, result } = setup();
    deps.onTaskDone.mockResolvedValueOnce(false);
    act(() => result.current.openTask(task({ id: 8, type: 'safe_place' })));
    await act(async () => { result.current.complete(); });
    expect(result.current.run?.result).toBe('failed');
    await act(async () => { result.current.run?.retry?.(); });
    expect(result.current.run?.result).toBe('ok');
    expect(deps.onTaskDone).toHaveBeenCalledTimes(2);
  });

  it('задание уже отмечено, вторая карточка не дошла — отметка остаётся', async () => {
    const { result } = setup();
    act(() => result.current.openTask(task({ id: 8, type: 'flashcard' })));
    await act(async () => { result.current.complete(); });
    act(() => result.current.saveFailed(vi.fn()));
    expect(result.current.run?.result).toBe('ok');
  });

  it('сохранение дошло после «Назад» — задание всё равно отмечается', () => {
    const { deps, result } = setup();
    act(() => result.current.openTask(task({ id: 9, type: 'flashcard' })));
    const late = result.current.complete;
    act(() => result.current.close());
    act(() => late());
    expect(deps.onTaskDone).toHaveBeenCalledWith(9);
  });

  // QA 2026-11, К1: запрос терапевта — задание «пройти тест». Открывает тест;
  // закрывает задание сервер, когда итог сохранён, а не «Назад» из теста.
  it('«Пройти тест на схемы» открывает тест и не закрывает задание с клиента', () => {
    const { deps, result } = setup();
    act(() => result.current.openTask(task({ id: 6, type: 'ysq_test', text: 'Пройти тест на схемы' })));
    expect(result.current.open).toEqual({ ex: 'ysq' });
    act(() => result.current.complete());
    expect(deps.onTaskDone).not.toHaveBeenCalled();
  });

  it('упражнение из библиотеки и «Назад» задание не закрывают', () => {
    const { deps, result } = setup();
    act(() => result.current.openTask(task({ id: 5, type: 'belief_check' })));
    act(() => result.current.close());
    expect(result.current.open).toBeNull();
    act(() => result.current.openExercise({ ex: 'belief' }));
    act(() => result.current.complete());
    expect(deps.onTaskDone).not.toHaveBeenCalled();
  });

  it('«Своё задание» ничего не открывает: его закрывает «Готово»', () => {
    const { deps, result } = setup();
    act(() => result.current.openTask(task({ type: 'custom', text: 'Позвонить маме' })));
    expect(result.current.open).toBeNull();
    expect(deps.onOpenTracker).not.toHaveBeenCalled();
  });
});
