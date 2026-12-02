import type { PracticeNote } from '../types';

/** Поля связей заметки: режимы, схемы и техники, о которых она. */
export type NoteLinks = Pick<
  PracticeNote,
  'modeIds' | 'schemaIds' | 'techniques'
>;
