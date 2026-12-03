import { describe, it, expect } from 'vitest';
import { groupModesByGroup } from './clientModeGroups';
import { weekDelta, groupSchemasByDomain, needBars, indexSparkBars, diaryPreview } from './clientOverviewModel';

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

describe('needBars', () => {
  it('нормирует оценку в %, пропускает отсутствующие; светофора «≤4» нет (b30: цвет — потребности)', () => {
    const bars = needBars({ attachment: 4, autonomy: 7, limits: 12 });
    expect(bars.map((b) => b.id)).toEqual(['attachment', 'autonomy', 'limits']);
    expect(bars[0]).toEqual({ id: 'attachment', label: 'Привязанность', hue: 28, value: 4, widthPct: 40 });
    expect(bars[1]).toMatchObject({ widthPct: 70 });
    expect(bars[2].widthPct).toBe(100);
  });
  it('нет данных → пусто', () => {
    expect(needBars(undefined)).toEqual([]);
    expect(needBars({})).toEqual([]);
  });
});

describe('indexSparkBars', () => {
  it('разворачивает в хронологию, режет до 14, пропуск — пустой столбик', () => {
    const hist = Array.from({ length: 20 }, (_, i) => ({ index: i === 1 ? null : 8 - (i % 3) }));
    const bars = indexSparkBars(hist);
    expect(bars).toHaveLength(14);
    expect(bars[bars.length - 1]).toEqual({ heightPct: 80, level: 'ok' });
    expect(bars[bars.length - 2]).toEqual({ heightPct: 0, level: 'none' });
  });
  it('уровни: warn и err', () => {
    expect(indexSparkBars([{ index: 5 }, { index: 3 }])).toEqual([
      { heightPct: 30, level: 'err' },
      { heightPct: 50, level: 'warn' },
    ]);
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

describe('weekDelta', () => {
  const h = (xs: (number | null)[]) => xs.map((index) => ({ index }));
  it('мало истории → null', () => expect(weekDelta(h([7, 6, 6]), 7)).toBeNull());
  it('нет оценок до сегодня → null', () => expect(weekDelta(h([7, null, null, null, null, null, null, null]), 7)).toBeNull());
  it('разница со средним предыдущих дней', () => expect(weekDelta(h([7, 6, 6, 6, 6, 6, 6, 6]), 7)).toBeCloseTo(1));
});
