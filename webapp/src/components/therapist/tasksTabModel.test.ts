import { describe, expect, it } from 'vitest';
import type { UserTask } from '../../api';
import { splitTasks } from './tasksTabModel';

const task = (id: number, over: Partial<UserTask> = {}): UserTask => ({
  id, userId: 7, assignedBy: 1, type: 'custom', text: `t${id}`, targetDays: null, needId: null,
  dueDate: null, done: null, completedAt: null, createdAt: '2026-11-01T10:00:00.000Z', ...over,
});

describe('splitTasks', () => {
  const today = '2026-12-04';

  it('активные — на лист, выполненные и «не вышло» — в свёртку', () => {
    const s = splitTasks([task(1, { done: true, completedAt: '2026-11-20' }), task(2), task(3, { done: false, completedAt: '2026-11-10' })], today);
    expect(s.open.map((t) => t.id)).toEqual([2]);
    expect(s.closed.map((t) => t.id).sort()).toEqual([1, 3]);
  });

  it('«сделано за месяц» — только выполненные за 30 дней; «не вышло» и старые не считаются', () => {
    const s = splitTasks([
      task(1, { done: true, completedAt: '2026-11-20' }),
      task(2, { done: true, completedAt: '2026-10-01' }),
      task(3, { done: false, completedAt: '2026-11-25' }),
    ], today);
    expect(s.doneMonth).toBe(1);
    expect(s.lastClosed).toBe('2026-11-25');
  });

  it('пусто — нулевой счёт и нет даты последнего', () => {
    expect(splitTasks([], today)).toEqual({ open: [], closed: [], doneMonth: 0, lastClosed: null });
    expect(splitTasks([task(1, { done: true })], today).lastClosed).toBeNull();
  });
});
