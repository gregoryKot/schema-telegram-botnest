import { describe, it, expect } from 'vitest';
import type { UserTask } from '../../../../shared/src/apiTypes';
import { overviewTasks, taskStatusText } from './overviewTasksModel';

const today = '2026-12-03';
const task = (id: number, over: Partial<UserTask> = {}) =>
  ({ id, type: 'custom', text: `Задание ${id}`, targetDays: null, dueDate: null, done: null, completedAt: null, createdAt: '2026-11-01T10:00:00Z', ...over }) as UserTask;

describe('overviewTasks', () => {
  it('несделанные (просроченное выше), затем сделанные за неделю; «не вышло» и давно сделанные — нет', () => {
    const { openCount, rows } = overviewTasks([
      task(1, { done: true, completedAt: '2026-12-01T10:00:00Z' }),
      task(2),
      task(3, { dueDate: '2026-11-30' }),
      task(4, { done: true, completedAt: '2026-11-01T10:00:00Z' }),
      task(5, { done: false, completedAt: '2026-12-02T10:00:00Z' }),
      task(6, { done: true, completedAt: '2026-12-02T10:00:00Z' }),
    ], today);
    expect(openCount).toBe(2);
    expect(rows.map((t) => t.id)).toEqual([3, 2, 6, 1]);
  });
  it('все сделаны давно — строк нет', () => {
    expect(overviewTasks([task(1, { done: true, completedAt: '2026-10-01T10:00:00Z' })], today)).toEqual({ openCount: 0, rows: [] });
  });
});

describe('taskStatusText', () => {
  it('сделано / серия с прогрессом / ждёт', () => {
    expect(taskStatusText(task(1, { done: true }))).toBe('сделано');
    expect(taskStatusText(task(2, { type: 'tracker', targetDays: 7, progress: 3 }))).toBe('3 из 7 дней');
    expect(taskStatusText(task(3, { type: 'tracker', targetDays: 7 }))).toBe('ждёт');
    expect(taskStatusText(task(4))).toBe('ждёт');
  });
});
