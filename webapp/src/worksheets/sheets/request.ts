import type { GratitudeDiaryEntry, ModeDiaryEntry, SchemaDiaryEntry } from '../../types';
import type { PhraseMarkId } from '../../../../shared/src/phraseCheck/criteria';

/** Что выгрузить. Без ответов — пустой бланк, с ответами — тот же лист заполненным. */
export type SheetRequest =
  | { id: 'belief'; answers?: { belief: string; forList: string[]; againstList: string[]; reframe: string } }
  | { id: 'schema'; schemaId?: string; answers?: Record<string, string> }
  | { id: 'mode'; modeId?: string; answers?: Record<string, string> }
  | { id: 'letter'; answers?: { text: string } }
  | { id: 'safe'; answers?: { overview: string; senses: Record<string, string> } }
  | { id: 'wheel'; answers?: Record<string, number> }
  | { id: 'warm'; answers?: { source: string; text: string }[] }
  | { id: 'phrase'; answers?: { phrase: string; marks: PhraseMarkId[]; rewrite: string } }
  | { id: 'flashcard' }
  | { id: 'schema_diary'; answers?: SchemaDiaryEntry }
  | { id: 'mode_diary'; answers?: ModeDiaryEntry }
  | { id: 'mode_week' }
  | { id: 'gratitude'; answers?: GratitudeDiaryEntry }
  | { id: 'tracker_week' }
  | { id: 'own_task'; text: string }
  /** Концептуализация для супервизии: из кабинета терапевта. name — только по его выбору. */
  | { id: 'case'; answers: CaseAnswers };

export interface CaseAnswers {
  name: string | null;
  /** «5 месяцев, 18 сессий». */
  facts: string;
  parts: { title: string; items: { head: string; lines: { label?: string; text: string }[] }[] }[];
}
