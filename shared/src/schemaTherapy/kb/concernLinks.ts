// Запросы → режимы и схемы (ConcernGuide.modeIds / schemaIds): обратная сторона для листов режима и схемы;
// заметки «Для терапевта» → запросы (PracticeNote.concernIds): обратная сторона для листа запроса.
import { KB_LINKS } from './links';

function concernsOf(field: 'modeIds' | 'schemaIds', id: string): string[] {
  return KB_LINKS.filter((l) => l.from === 'concern' && l.field === field)
    .flatMap((l) => l.pairs())
    .filter(([, target]) => target === id)
    .map(([concernId]) => concernId);
}

export const concernsOfMode = (modeId: string): string[] =>
  concernsOf('modeIds', modeId);

export const concernsOfSchema = (schemaId: string): string[] =>
  concernsOf('schemaIds', schemaId);

/** Заметки «Для терапевта» о запросе (обратная сторона PracticeNote.concernIds). */
export const notesOfConcern = (concernId: string): string[] =>
  KB_LINKS.filter((l) => l.from === 'note' && l.to === 'concern')
    .flatMap((l) => l.pairs())
    .filter(([, target]) => target === concernId)
    .map(([noteId]) => noteId);
