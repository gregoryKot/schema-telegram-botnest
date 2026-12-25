import { describe, it, expect } from 'vitest';
import type { UserTask } from '../../../../shared/src/apiTypes';
import { overviewStatus } from './overviewStatusModel';

const today = '2026-12-04';
const task = (id: number, over: Partial<UserTask> = {}) =>
  ({ id, type: 'custom', text: `Задание ${id}`, targetDays: null, dueDate: null, done: null, completedAt: null, createdAt: '2026-11-01T10:00:00Z', ...over }) as UserTask;
const texts = (i: Partial<Parameters<typeof overviewStatus>[0]>) => overviewStatus({ tasks: [], today, ...i }).map((p) => p.text);

describe('overviewStatus', () => {
  it('пусто — частей нет', () => {
    expect(overviewStatus({ tasks: [], today })).toEqual([]);
  });

  it('задания без просрочки: число согласовано (1 / 2 / 5), сделанные не считаются', () => {
    const open = (n: number) => Array.from({ length: n }, (_, i) => task(i + 1));
    expect(texts({ tasks: [...open(1), task(9, { done: true, completedAt: '2026-12-03T10:00:00Z' })] })).toEqual(['1 задание ждёт']);
    expect(texts({ tasks: open(2) })).toEqual(['2 задания ждут']);
    expect(texts({ tasks: open(5) })).toEqual(['5 заданий ждут']);
  });

  it('просрочка — отдельной выделенной частью после числа заданий', () => {
    const parts = overviewStatus({ tasks: [task(1), task(2, { dueDate: '2026-12-01' }), task(3, { dueDate: '2026-11-20' })], today });
    expect(parts).toEqual([{ text: '3 задания ждут' }, { text: '2 просрочено', strong: true }]);
  });
});
