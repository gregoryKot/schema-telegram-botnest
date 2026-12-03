import { describe, it, expect } from 'vitest';
import { groupModesByGroup } from './clientModeGroups';
import { groupSchemasByDomain, diaryPreview } from './clientOverviewModel';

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

describe('diaryPreview', () => {
  it('резолвит заголовки, считает «+N», ограничивает лимитом', () => {
    const rows = diaryPreview([
      { type: 'schema', date: '2026-07-01', schemaIds: ['abandonment', 'mistrust'], excerpt: 'a' },
      { type: 'mode', date: '2026-07-02', modeId: 'vulnerable_child', excerpt: 'b' },
      { type: 'gratitude', date: '2026-07-03', excerpt: 'c' },
    ], 2);
    expect(rows).toHaveLength(2);
    expect(rows[0].typeLabel).toBe('Дневник схем');
    expect(rows.map((r) => r.type)).toEqual(['schema', 'mode']);
    expect(rows[0].title).toMatch(/ \+1$/);
    expect(rows[1].typeLabel).toBe('Дневник режимов');
    expect(rows[1].title.length).toBeGreaterThan(0);
  });
  it('схема без id и режим без id не падают', () => {
    const rows = diaryPreview([{ type: 'schema', date: 'd', excerpt: '' }, { type: 'mode', date: 'd', excerpt: '' }]);
    expect(rows[0].title).toBe('Схема');
    expect(rows[1].title).toBe('Режим');
  });
});
