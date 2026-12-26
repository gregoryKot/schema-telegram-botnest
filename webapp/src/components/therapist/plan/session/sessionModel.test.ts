import { describe, it, expect } from 'vitest';
import type { PlanItem } from '../../../../../../shared/src/therapy/plan/planItem';
import type { TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import { pathTemplate } from '../../../../../../shared/src/therapy/path/templates';
import { freshPath, leftSheet, sheetItems, shortPhaseName, type SheetClock } from './sessionModel';

const item = (over: Partial<PlanItem>): PlanItem => ({
  id: 1, rubric: 'custom', text: 'пункт', status: 'done', position: 0, sourceAddress: null, source: null,
  taskId: null, phaseId: null, createdAt: '2026-12-21T12:00:00.000Z', updatedAt: '2026-12-21T12:00:00.000Z', ...over,
});
// 2026-12-21 — понедельник
const clock = (over: Partial<SheetClock> = {}): SheetClock => ({ today: '2026-12-22', nextSession: null, meetingDays: [], notes: [], ...over });

describe('лист сессии', () => {
  it('отмеченное остаётся, пока нет заметки и не прошла встреча', () => {
    expect(leftSheet(item({}), clock())).toBe(false);
    expect(leftSheet(item({}), clock({ notes: [{ createdAt: '2026-12-21T09:00:00.000Z' }] }))).toBe(false); // заметка до отметки
    expect(leftSheet(item({}), clock({ notes: [{ createdAt: '2026-12-21T13:00:00.000Z' }] }))).toBe(true);
    expect(leftSheet(item({}), clock({ nextSession: '2026-12-21T18:00' }))).toBe(true);
    expect(leftSheet(item({}), clock({ nextSession: '2026-12-22T18:00' }))).toBe(false); // встреча сегодня — ещё не прошла
    expect(leftSheet(item({}), clock({ meetingDays: [1] }))).toBe(true);
    expect(leftSheet(item({}), clock({ meetingDays: [3] }))).toBe(false);
    expect(leftSheet(item({}), clock({ today: '2026-12-29' }))).toBe(true); // неделя прошла
  });

  it('на листе — active, под ним свежее отмеченное текущей фазы', () => {
    const items = [
      item({ id: 1, status: 'active', position: 2 }), item({ id: 2, position: 1 }),
      item({ id: 3, status: 'planned' }), item({ id: 4, updatedAt: '2026-11-01T12:00:00.000Z' }),
    ];
    expect(sheetItems(items, clock()).map((i) => i.id)).toEqual([1, 2]); // неотмеченное выше отмеченного
    const old = [item({ id: 5, phaseId: 10 }), item({ id: 6, phaseId: 11 })];
    expect(sheetItems(old, clock(), 11).map((i) => i.id)).toEqual([6]);
  });

  it('короткое имя: из шаблона, у переименованной — часть до двоеточия', () => {
    const tpl = pathTemplate((t) => t, 'general')!.phases[3];
    expect(shortPhaseName({ name: tpl.name }, tpl)).toBe('Автономия');
    expect(shortPhaseName({ name: 'Мост: к жизни' }, tpl)).toBe('Мост');
  });

  it('свежий путь — собран сегодня и ничего не отмечено', () => {
    const path = { createdAt: '2026-12-22T08:00:00.000Z', replaceable: true } as unknown as TherapyPath;
    expect(freshPath({ ...path, replaceable: false }, [], clock())).toBe(false);
    expect(freshPath(path, [item({ updatedAt: '2026-12-01T00:00:00.000Z' })], clock())).toBe(true);
    expect(freshPath(path, [item({ updatedAt: '2026-12-22T09:00:00.000Z' })], clock())).toBe(false);
    expect(freshPath(path, [], clock({ notes: [{ createdAt: '2026-12-22T09:00:00.000Z' }] }))).toBe(false);
    expect(freshPath(path, [], clock({ today: '2026-12-23' }))).toBe(false);
  });
});
