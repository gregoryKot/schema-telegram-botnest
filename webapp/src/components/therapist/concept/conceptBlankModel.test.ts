import { describe, it, expect } from 'vitest';
import type { ConceptGraphModel } from '../../../../../shared/src/therapy/conceptGraph/conceptGraphTypes';
import { blankNeeds, modeSheets, textLines } from './conceptBlankModel';
import type { RecordGroup, RecordItem } from './conceptTabModel';

const item = (id: string): RecordItem => ({ kind: 'mode', id, term: id, name: id, title: id, sub: '', note: '', group: '', alias: '', filled: false });
const group = (id: string, ...ids: string[]): RecordGroup => ({ id, title: id, hint: '', items: ids.map(item) });

describe('conceptBlankModel', () => {
  it('textLines: по переводу строки, пустые отброшены, null — пусто', () => {
    expect(textLines('  Отец ушёл \n\n   \nМама работала')).toEqual(['Отец ушёл', 'Мама работала']);
    expect(textLines(null)).toEqual([]);
  });

  it('modeSheets: четыре листа всегда; три копинг-группы — один лист, название из справочника', () => {
    const sheets = modeSheets([group('critic', 'a'), group('coping_avoidance', 'b'), group('coping_surrender', 'c')]);
    expect(sheets.map((s) => [s.id, s.title, s.items.map((m) => m.id)])).toEqual([
      ['critic', 'Критикующие режимы', ['a']],
      ['child', 'Детские режимы', []],
      ['coping', 'Копинговые режимы', ['c', 'b']],
      ['healthy', 'Здоровые режимы', []],
    ]);
    expect(sheets.map((s) => s.wide)).toEqual([false, false, true, true]);
  });

  it('blankNeeds: статус только у потребности со связью; без связей её в бланке нет', () => {
    const graph = {
      schemas: [{ needIds: ['autonomy'] }],
      lanes: { healthy: [], child: [], critic: [], coping: [] },
    } as unknown as ConceptGraphModel;
    const needs = blankNeeds(graph);
    expect(needs).toEqual([expect.objectContaining({ id: 'autonomy', status: 'blocked', statusLabel: 'блокирована' })]);
    expect(needs.find((n) => n.id === 'play')).toBeUndefined();
  });

  it('blankNeeds: потребности из схем и здоровых режимов вместе, без повторов, в порядке NEED_ORDER', () => {
    const graph = {
      schemas: [{ needIds: ['autonomy', 'attachment'] }],
      lanes: { healthy: [{ needs: [{ id: 'attachment' }, { id: 'play' }] }], child: [], critic: [], coping: [] },
    } as unknown as ConceptGraphModel;
    const ids = blankNeeds(graph).map((n) => n.id);
    expect(ids).toHaveLength(3);
    expect(new Set(ids).size).toBe(3);
    expect(blankNeeds(graph).map((n) => [n.id, n.status])).toEqual(expect.arrayContaining([['autonomy', 'blocked'], ['attachment', 'both'], ['play', 'met']]));
    expect(blankNeeds({ schemas: [], lanes: { healthy: [], child: [], critic: [], coping: [] } } as unknown as ConceptGraphModel)).toEqual([]);
  });
});
