import { describe, it, expect } from 'vitest';
import type { UserTask } from '../../../../shared/src/apiTypes';
import { moreLabel, overviewTasks } from './overviewTasksModel';

const today = '2026-12-03';
const task = (id: number, over: Partial<UserTask> = {}) =>
  ({ id, type: 'custom', text: `Задание ${id}`, targetDays: null, dueDate: null, done: null, completedAt: null, createdAt: '2026-11-01T10:00:00Z', ...over }) as UserTask;

describe('overviewTasks', () => {
  it('несделанные (просроченное выше), затем сделанные за неделю; «не вышло» и давно сделанные — нет', () => {
    const { openCount, overdueCount, rows } = overviewTasks([
      task(1, { done: true, completedAt: '2026-12-01T10:00:00Z' }),
      task(2),
      task(3, { dueDate: '2026-11-30' }),
      task(4, { done: true, completedAt: '2026-11-01T10:00:00Z' }),
      task(5, { done: false, completedAt: '2026-12-02T10:00:00Z' }),
      task(6, { done: true, completedAt: '2026-12-02T10:00:00Z' }),
    ], today);
    expect(openCount).toBe(2);
    expect(overdueCount).toBe(1);
    expect(rows.map((t) => t.id)).toEqual([3, 2, 6, 1]);
  });
  it('все сделаны давно — строк нет', () => {
    expect(overviewTasks([task(1, { done: true, completedAt: '2026-10-01T10:00:00Z' })], today)).toEqual({ openCount: 0, overdueCount: 0, rows: [] });
  });
});

describe('moreLabel', () => {
  it('скрыты одни сделанные — «ещё N сделанных»; среди скрытых есть несделанные — просто «ещё N»', () => {
    expect(moreLabel(2, 2)).toBe('ещё 2 сделанных');
    expect(moreLabel(1, 3)).toBe('ещё 1 сделанное');
    expect(moreLabel(5, 6)).toBe('ещё 5 сделанных');
    expect(moreLabel(2, 0)).toBe('ещё 2');
    expect(moreLabel(4, 3)).toBe('ещё 4');
  });
});
