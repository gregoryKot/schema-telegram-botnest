import { describe, it, expect } from 'vitest';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { statusHue, workedRows } from './planStatusTone';

const item = (id: number): PlanItem => ({
  id, clientId: '7', rubric: 'custom', text: 'пункт', status: 'planned', position: 0,
  sourceAddress: null, source: null, taskId: null, phaseId: null, createdAt: '', updatedAt: '',
});

describe('statusHue', () => {
  it('в работе — солома, намечено — небо, сделано — зелень; неизвестный — как «намечено»', () => {
    expect([statusHue('active'), statusHue('planned'), statusHue('done')]).toEqual([70, 240, 135]);
    expect(statusHue('future')).toBe(statusHue('planned'));
  });
});

describe('workedRows', () => {
  const sum = (lastDate: string, lastNoteId: number) => ({ count: 1, lastDate, lastNoteId });
  it('только пункты с записями, свежие первыми, по дате и затем по id записи', () => {
    const work = new Map([[1, sum('2026-11-01', 5)], [2, sum('2026-11-20', 3)], [3, sum('2026-11-20', 9)]]);
    expect(workedRows([item(1), item(2), item(3), item(4)], work).map((r) => r.item.id)).toEqual([3, 2, 1]);
  });
  it('обрезает по пределу; пустая сводка — пустой список', () => {
    const work = new Map([[1, sum('2026-11-01', 1)], [2, sum('2026-11-02', 2)]]);
    expect(workedRows([item(1), item(2)], work, 1)).toHaveLength(1);
    expect(workedRows([item(1)], new Map())).toEqual([]);
  });
});
