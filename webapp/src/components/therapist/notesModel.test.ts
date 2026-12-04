import { describe, it, expect } from 'vitest';
import { buildNoteItems, filterNotes, countByFilter, splitByMeeting, type SchemaNoteData } from './notesModel';
import { ALL_SCHEMAS } from '../../../../shared/src/schemaTherapy/schemaTherapyData';

const sid = ALL_SCHEMAS[0].id;
const empty = { triggers: '', feelings: '', thoughts: '', origins: '', reality: '', healthyView: '', behavior: '' };
const schemaNote: SchemaNoteData = { schemaId: sid, ...empty, triggers: 'упрёк', thoughts: '  ' };

describe('notesModel', () => {
  const items = buildNoteItems(
    [
      { type: 'schema', date: '2026-10-01', schemaIds: [sid, 'x', 'y'], excerpt: 'a' },
      { type: 'gratitude', date: '2026-10-02', excerpt: 'b' },
    ],
    [schemaNote],
    [],
  );

  it('порядок: дневник, затем карточки; заголовок с «+N»', () => {
    expect(items.map(i => i.kind)).toEqual(['schema', 'gratitude', 'schema']);
    expect(items[0].title).toBe(`${ALL_SCHEMAS[0].name} +2`);
    expect(items[1].typeLabel).toBe('Дневник благодарности');
  });
  it('в карточке только заполненные поля, даты нет', () => {
    expect(items[2].fields).toEqual([{ label: 'Триггеры', val: 'упрёк' }]);
    expect(items[2].date).toBeNull();
  });
  it('фильтр и счётчики', () => {
    expect(filterNotes(items, 'schema')).toHaveLength(2);
    expect(filterNotes(items, 'all')).toHaveLength(3);
    expect(countByFilter(items)).toEqual({ all: 3, schema: 2, mode: 0, gratitude: 1 });
  });
});

describe('splitByMeeting', () => {
  const items = buildNoteItems(
    [
      { type: 'schema', date: '2026-12-02', schemaIds: [sid], excerpt: 'после' },
      { type: 'gratitude', date: '2026-11-27', excerpt: 'в день встречи' },
      { type: 'mode', date: '2026-11-18', modeId: 'punitive_critic', excerpt: 'раньше' },
    ],
    [{ ...schemaNote, updatedAt: '2026-11-28T10:00:00.000Z' }],
    [],
  );
  const excerpts = (list: { excerpt: string }[]) => list.map(i => i.excerpt);

  it('с дня встречи включительно — на лист, раньше — тихий список, карточки — отдельно с датой обновления', () => {
    const { after, earlier, cards } = splitByMeeting(items, '2026-11-27');
    expect(excerpts(after)).toEqual(['после', 'в день встречи']);
    expect(excerpts(earlier)).toEqual(['раньше']);
    expect(cards.map(c => [c.typeLabel, c.updatedAt])).toEqual([['Схема-карточка', '2026-11-28T10:00:00.000Z']]);
  });

  it('встречи не было — листа нет, все записи дневника тихим списком', () => {
    const { after, earlier, cards } = splitByMeeting(items, null);
    expect(after).toEqual([]);
    expect(excerpts(earlier)).toEqual(['после', 'в день встречи', 'раньше']);
    expect(cards).toHaveLength(1);
  });
});
