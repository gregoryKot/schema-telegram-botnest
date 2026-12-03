import { describe, it, expect } from 'vitest';
import { limitTermGroups } from './termGroupsLimit';
import type { TermGroup } from '../clientOverviewModel';

const g = (id: string, n: number): TermGroup => ({ id, name: id, hue: 1, items: Array.from({ length: n }, (_, i) => ({ id: `${id}${i}`, name: `${id}${i}` })) });
const sizes = (r: ReturnType<typeof limitTermGroups>) => r.groups.map((x) => x.items.length);

describe('limitTermGroups', () => {
  const groups = [g('a', 4), g('b', 3), g('c', 3)];
  it('без limit и ровно по limit — всё, скрытого нет', () => {
    expect(limitTermGroups(groups)).toEqual({ groups, hidden: 0 });
    expect(limitTermGroups(groups, 10)).toEqual({ groups, hidden: 0 });
  });
  it('limit+1 — скрыт один, последняя группа теряет хвост', () => {
    const r = limitTermGroups(groups, 9);
    expect(sizes(r)).toEqual([4, 3, 2]);
    expect(r.hidden).toBe(1);
  });
  it('обрезка посреди группы; опустевшая группа не рисуется', () => {
    const r = limitTermGroups(groups, 5);
    expect(sizes(r)).toEqual([4, 1]);
    expect(r.hidden).toBe(5);
    expect(sizes(limitTermGroups(groups, 4))).toEqual([4]);
  });
});
