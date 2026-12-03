// Связи заметок «Для терапевта» с режимами, схемами и техниками: одна таблица по id заметки,
// заметки собираются из ~200 файлов practice*.ts, поэтому поля не лежат в самих заметках.
import { PRACTICE_NOTE_LINKS_1 } from './noteLinks/part1';
import { PRACTICE_NOTE_LINKS_2 } from './noteLinks/part2';
import { PRACTICE_NOTE_LINKS_3 } from './noteLinks/part3';
import { PRACTICE_NOTE_LINKS_4 } from './noteLinks/part4';
import { PRACTICE_NOTE_LINKS_5 } from './noteLinks/part5';
import { PRACTICE_NOTE_CONCERNS } from './noteLinks/concerns';
import type { NoteLinks } from './noteLinks/types';
import type { PracticeNote } from './types';

export const PRACTICE_NOTE_LINKS: Readonly<Record<string, NoteLinks>> = {
  ...PRACTICE_NOTE_LINKS_1,
  ...PRACTICE_NOTE_LINKS_2,
  ...PRACTICE_NOTE_LINKS_3,
  ...PRACTICE_NOTE_LINKS_4,
  ...PRACTICE_NOTE_LINKS_5,
};

/** Заметки с полями связей из таблиц (режимы/схемы/техники и запросы); заметка без строки остаётся как есть. */
export function withNoteLinks(notes: PracticeNote[]): PracticeNote[] {
  return notes.map((n) => {
    const links = PRACTICE_NOTE_LINKS[n.id];
    const concernIds = PRACTICE_NOTE_CONCERNS[n.id];
    if (!links && !concernIds) return n;
    return { ...n, ...links, ...(concernIds && { concernIds }) };
  });
}
