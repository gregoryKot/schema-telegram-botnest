import { describe, it, expect } from 'vitest';
import { groupModesByGroup } from './clientModeGroups';
import { groupSchemasByDomain } from './clientOverviewModel';

describe('groupSchemasByDomain', () => {
  it('пусто → нет плиток', () => expect(groupSchemasByDomain([])).toEqual([]));
  it('группирует по доменам в порядке справочника, неизвестные id игнорирует', () => {
    const tiles = groupSchemasByDomain(['abandonment', 'emotional_deprivation', 'nope']);
    expect(tiles).toHaveLength(1);
    expect(tiles[0].id).toBe('rejection');
    expect(tiles[0].items.map((s) => s.id)).toEqual(['emotional_deprivation', 'abandonment']);
    expect(typeof tiles[0].hue).toBe('number');
  });
});

describe('groupModesByGroup', () => {
  it('пусто → нет групп', () => expect(groupModesByGroup([])).toEqual([]));
  it('режимы встают в свои группы в порядке справочника, неизвестные id игнорирует', () => {
    const groups = groupModesByGroup(['demanding_critic', 'vulnerable_child', 'nope']);
    expect(groups.map((g) => [g.id, g.name, g.items.map((m) => m.name)])).toEqual([
      ['child', 'Детские режимы', ['Уязвимый Ребёнок']],
      [groups[1].id, groups[1].name, ['Требовательный Критик']],
    ]);
    expect(groups[1].hue).toBe(310);
  });
});
