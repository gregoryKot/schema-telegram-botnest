import { describe, it, expect } from 'vitest';
import type { TherapistNote, UserTask } from '../../../../shared/src/apiTypes';
import { overviewStatus } from './overviewStatusModel';

const today = '2026-12-04';
const note = (id: number, date: string) => ({ id, date, text: 'т', createdAt: `${date}T10:00:00Z` }) as unknown as TherapistNote;
const task = (id: number, over: Partial<UserTask> = {}) =>
  ({ id, type: 'custom', text: `Задание ${id}`, targetDays: null, dueDate: null, done: null, completedAt: null, createdAt: '2026-11-01T10:00:00Z', ...over }) as UserTask;
const texts = (i: Partial<Parameters<typeof overviewStatus>[0]>) => overviewStatus({ notes: [], tasks: [], history: null, today, ...i }).map((p) => p.text);

describe('overviewStatus', () => {
  it('пусто — частей нет', () => {
    expect(overviewStatus({ notes: [], tasks: [], history: [], today })).toEqual([]);
  });

  it('только заметка — давность самой поздней сессии', () => {
    expect(texts({ notes: [note(1, '2026-11-01'), note(2, '2026-11-28')] })).toEqual(['прошлая сессия 6 дней назад']);
  });

  it('сессия с будущей датой — части о ней нет', () => {
    expect(texts({ notes: [note(1, '2026-12-10')] })).toEqual([]);
  });

  it('задания без просрочки: число согласовано (1 / 2 / 5), сделанные не считаются', () => {
    const open = (n: number) => Array.from({ length: n }, (_, i) => task(i + 1));
    expect(texts({ tasks: [...open(1), task(9, { done: true, completedAt: '2026-12-03T10:00:00Z' })] })).toEqual(['1 задание ждёт']);
    expect(texts({ tasks: open(2) })).toEqual(['2 задания ждут']);
    expect(texts({ tasks: open(5) })).toEqual(['5 заданий ждут']);
  });

  it('просрочка — отдельной выделенной частью после числа заданий', () => {
    const parts = overviewStatus({ notes: [], tasks: [task(1), task(2, { dueDate: '2026-12-01' }), task(3, { dueDate: '2026-11-20' })], history: null, today });
    expect(parts).toEqual([{ text: '3 задания ждут' }, { text: '2 просрочено', strong: true }]);
  });

  it('индекс — «было → стало» с даты прошлой сессии; без истории (офлайн) и с одним днём — части нет', () => {
    const history = [{ date: '2026-11-10', index: 2 }, { date: '2026-11-28', index: 4.4 }, { date: '2026-12-03', index: 6.8 }];
    expect(texts({ notes: [note(1, '2026-11-28')], history })).toEqual(['прошлая сессия 6 дней назад', 'индекс 4,4 → 6,8']);
    expect(texts({ history })).toEqual(['индекс 2,0 → 6,8']);
    expect(texts({ notes: [note(1, '2026-11-28')], history: null })).toEqual(['прошлая сессия 6 дней назад']);
    expect(texts({ history: [{ date: '2026-12-03', index: 6.8 }] })).toEqual([]);
  });
});
