import type { TherapistNote } from '../../api';
import { compareNotesAsc, type TherapistNotesPage } from '../../../../shared/src/therapy/notesPage';
import { splitSentences } from '../../../../shared/src/schemaTherapy/guide/sentences';

/** Первая фраза записи — подпись свёрнутой строки архива: первая строка текста, её первое предложение. */
export function notePreview(text: string): string {
  const line = text.trim().split('\n')[0] ?? '';
  return splitSentences(line)[0] ?? '';
}

/** Свежая запись страницы — она раскрыта в архиве, пока терапевт не пришёл к другой из журнала. */
export function latestNote(notes: TherapistNote[]): TherapistNote | null {
  return notes.reduce<TherapistNote | null>((best, n) => (!best || compareNotesAsc(n, best) > 0 ? n : best), null);
}

/** Тихая строка статуса вкладки: сколько сессий записано и дата последней. Пусто — ничего. */
export function sessionsStatus(page: TherapistNotesPage): { total: number; lastDate: string } | null {
  const last = latestNote(page.notes);
  return page.total > 0 && last ? { total: page.total, lastDate: last.date } : null;
}
