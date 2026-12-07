import { getModeById } from '../../schemaTherapyData';
import { diaryTitle } from './diaryTitle';
import type { GuideTermRef } from './guide/guideTermContext';
import { noteTerms, schemaName, type NoteTerm } from './noteTerms';

export type NoteKind = 'schema' | 'mode' | 'gratitude';
export type NoteFilter = 'all' | NoteKind;

export type DiaryEntry = {
  type: NoteKind;
  date: string;
  schemaIds?: string[];
  modeId?: string;
  excerpt: string;
};

export type SchemaNoteData = {
  schemaId: string;
  triggers: string; feelings: string; thoughts: string;
  origins: string; reality: string; healthyView: string; behavior: string;
  updatedAt?: string;
};

export type ModeNoteData = {
  modeId: string;
  triggers: string; feelings: string; thoughts: string;
  needs: string; behavior: string; origins: string; healthyView: string;
  modeFunction: string; needsMet: string;
  updatedAt?: string;
};

export interface NoteField { label: string; val: string }

export interface NoteItem {
  key: string;
  kind: NoteKind;
  typeLabel: string;
  title: string;
  /** Запись справочника за заголовком: схема или режим записи. */
  term?: GuideTermRef;
  date: string | null;
  /** Карточка схемы или режима: когда клиент её обновлял (ISO), у записей дневника нет. */
  updatedAt?: string;
  excerpt: string; fields: NoteField[];
  terms: NoteTerm[];
}

export const FILTERS: { id: NoteFilter; label: string }[] = [
  { id: 'all', label: 'Все' },
  { id: 'schema', label: 'Схемы' },
  { id: 'mode', label: 'Режимы' },
  { id: 'gratitude', label: 'Благодарность' },
];

const nonEmpty = (fields: { label: string; val?: string }[]): NoteField[] =>
  fields.filter((f): f is NoteField => !!f.val?.trim());


/** Единый список записей: события дневника, затем схема-карточки, затем режим-карточки. */
export function buildNoteItems(diary: DiaryEntry[], schemaNotes: SchemaNoteData[], modeNotes: ModeNoteData[]): NoteItem[] {
  const items: NoteItem[] = diary.map((e, i) => ({
    key: `d${i}`, kind: e.type, ...diaryTitle(e), date: e.date, excerpt: e.excerpt, fields: [], terms: noteTerms(e.schemaIds, e.type === 'mode' ? e.modeId : undefined),
  }));
  for (const n of schemaNotes) {
    items.push({
      key: `s${n.schemaId}`, kind: 'schema', typeLabel: 'Схема-карточка', title: schemaName(n.schemaId) ?? n.schemaId, term: { kind: 'schema', id: n.schemaId },
      date: null, updatedAt: n.updatedAt, excerpt: '', terms: noteTerms([n.schemaId]),
      fields: nonEmpty([
        { label: 'Триггеры', val: n.triggers }, { label: 'Чувства', val: n.feelings }, { label: 'Мысли', val: n.thoughts },
        { label: 'Корни', val: n.origins }, { label: 'Проверка реальности', val: n.reality },
        { label: 'Здоровый взгляд', val: n.healthyView }, { label: 'Поведение', val: n.behavior },
      ]),
    });
  }
  for (const n of modeNotes) {
    items.push({
      key: `m${n.modeId}`, kind: 'mode', typeLabel: 'Режим-карточка', title: getModeById(n.modeId)?.name ?? n.modeId, term: { kind: 'mode', id: n.modeId },
      date: null, updatedAt: n.updatedAt, excerpt: '', terms: noteTerms([], n.modeId),
      fields: nonEmpty([
        { label: 'Триггеры', val: n.triggers }, { label: 'Чувства', val: n.feelings }, { label: 'Мысли', val: n.thoughts },
        { label: 'Поведение', val: n.behavior }, { label: 'Функция режима', val: n.modeFunction },
        { label: 'Потребности', val: n.needs }, { label: 'Даёт ли то, что нужно', val: n.needsMet },
        { label: 'Корни', val: n.origins }, { label: 'Здоровый взгляд', val: n.healthyView },
      ]),
    });
  }
  return items;
}

export function filterNotes(items: NoteItem[], filter: NoteFilter): NoteItem[] {
  return filter === 'all' ? items : items.filter(i => i.kind === filter);
}

export function countByFilter(items: NoteItem[]): Record<NoteFilter, number> {
  return {
    all: items.length,
    schema: items.filter(i => i.kind === 'schema').length,
    mode: items.filter(i => i.kind === 'mode').length,
    gratitude: items.filter(i => i.kind === 'gratitude').length,
  };
}

/**
 * Раскладка вкладки: записи дневника с дня прошлой встречи (`meetingDay`, YYYY-MM-DD) — на цветной лист,
 * более ранние — тихим списком, карточки схем и режимов (без даты) — в свёртку справа. Встречи нет — всё тихо.
 * День встречи включается: запись того же дня обычно сделана после сессии.
 */
export function splitByMeeting(items: readonly NoteItem[], meetingDay: string | null): { after: NoteItem[]; earlier: NoteItem[]; cards: NoteItem[] } {
  const dated = items.filter((i) => i.date != null);
  const isAfter = (i: NoteItem) => meetingDay != null && (i.date as string) >= meetingDay;
  return { after: dated.filter(isAfter), earlier: dated.filter((i) => !isAfter(i)), cards: items.filter((i) => i.date == null) };
}
