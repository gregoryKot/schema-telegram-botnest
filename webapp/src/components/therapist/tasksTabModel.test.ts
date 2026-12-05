import { describe, expect, it } from 'vitest';
import type { UserTask } from '../../api';
import { splitTasks, taskDueLabel } from './tasksTabModel';

const task = (id: number, over: Partial<UserTask> = {}): UserTask => ({
  id, userId: 7, assignedBy: 1, type: 'custom', text: `t${id}`, targetDays: null, needId: null,
  dueDate: null, done: null, completedAt: null, createdAt: '2026-11-01T10:00:00.000Z', ...over,
});

describe('splitTasks', () => {
  const today = '2026-12-04';

  it('активные — отдельно, выполненные и «не вышло» — закрытые', () => {
    const s = splitTasks([task(1, { done: true, completedAt: '2026-11-20' }), task(2), task(3, { done: false, completedAt: '2026-11-10' })], today);
    expect(s.open.map((t) => t.id)).toEqual([2]);
    expect(s.closed.map((t) => t.id).sort()).toEqual([1, 3]);
  });

  it('закрытые — свежее закрытие выше, без даты в конце', () => {
    const s = splitTasks([
      task(1, { done: true, completedAt: '2026-10-01' }),
      task(2, { done: true }),
      task(3, { done: false, completedAt: '2026-11-25' }),
    ], today);
    expect(s.closed.map((t) => t.id)).toEqual([3, 1, 2]);
  });

  it('пусто — пустые списки', () => {
    expect(splitTasks([], today)).toEqual({ open: [], closed: [] });
  });
});

describe('taskDueLabel', () => {
  it('у просроченного — «срок прошёл», у остальных — срок как в taskMeta', () => {
    expect(taskDueLabel(task(1, { dueDate: '2026-12-03' }), 'overdue', '2026-12-05')).toMatch(/^срок прошёл 3 дек/);
    expect(taskDueLabel(task(1, { dueDate: '2026-12-03' }), 'soon', '2026-12-02')).toMatch(/^до 3 дек/);
  });
});
