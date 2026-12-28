import { describe, it, expect } from 'vitest';
import type { TherapistNote } from '../../../../shared/src/apiTypes';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';
import { latestNote, overviewState, planBlock } from './overviewWorkModel';

const note = (id: number, date: string, createdAt = `${date}T10:00:00Z`) => ({ id, date, createdAt, text: '' }) as unknown as TherapistNote;
const item = (id: number, status: PlanItem['status']) => ({ id, status, text: `п${id}` }) as unknown as PlanItem;

describe('latestNote', () => {
  it('самая поздняя по дате, при равенстве — по времени создания; порядок массива не важен', () => {
    expect(latestNote([note(1, '2026-10-03'), note(2, '2026-11-01'), note(3, '2026-11-01', '2026-11-01T12:00:00Z')])!.id).toBe(3);
    expect(latestNote([])).toBeNull();
  });
});

describe('planBlock', () => {
  it('сбой и загрузка — особые виды (узла нет)', () => {
    expect(planBlock(null, true).kind).toBe('failed');
    expect(planBlock(null, false).kind).toBe('pending');
  });
  it('пунктов нет или все сняты — «плана нет»; есть, но не в работе — idle', () => {
    expect(planBlock([], false).kind).toBe('empty');
    expect(planBlock([item(1, 'dropped')], false).kind).toBe('empty');
    expect(planBlock([item(1, 'done'), item(2, 'planned'), item(3, 'planned')], false)).toEqual({ kind: 'idle', next: item(2, 'planned') });
    expect(planBlock([item(1, 'done'), item(2, 'postponed')], false)).toEqual({ kind: 'idle', next: null });
    const safety = { ...item(5, 'planned'), rubric: 'safety' as const };
    expect(planBlock([item(2, 'planned'), safety], false)).toEqual({ kind: 'idle', next: safety });
  });
  it('берётся первый пункт в работе', () => {
    const b = planBlock([item(1, 'planned'), item(2, 'active'), item(3, 'active')], false);
    expect(b.kind === 'active' && b.item.id).toBe(2);
  });
});

describe('overviewState: новый клиент', () => {
  const base = { request: false, goals: false, memo: false, schemas: 0, modes: 0, notes: 0, diary: 0, tasks: 0, plan: { kind: 'empty' } as const };
  it('нет ничего, план пуст или не загрузился — «new»', () => {
    expect(overviewState(base)).toBe('new');
    expect(overviewState({ ...base, plan: { kind: 'failed' } })).toBe('new');
  });
  it('пусто, но план ещё грузится — «wait»: ни «Первой сессии», ни дорожки', () => {
    expect(overviewState({ ...base, plan: { kind: 'pending' } })).toBe('wait');
  });
  it('есть что-то одно — «filled», даже пока план грузится', () => {
    for (const k of ['request', 'goals', 'memo'] as const) expect(overviewState({ ...base, [k]: true })).toBe('filled');
    for (const k of ['schemas', 'modes', 'notes', 'diary', 'tasks'] as const) expect(overviewState({ ...base, [k]: 1 })).toBe('filled');
    expect(overviewState({ ...base, plan: { kind: 'idle', next: null } })).toBe('filled');
    expect(overviewState({ ...base, notes: 1, plan: { kind: 'pending' } })).toBe('filled');
  });
});
