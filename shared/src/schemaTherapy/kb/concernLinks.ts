// Запросы → режимы и схемы, заметки «Для терапевта» → режимы, схемы, техники и запросы: обратная сторона для их листов.
import { KB_LINKS, type KbLink } from './links';

function sourcesOf(
  from: KbLink['from'],
  to: KbLink['to'],
  id: string,
): string[] {
  return KB_LINKS.filter((l) => l.from === from && l.to === to)
    .flatMap((l) => l.pairs())
    .filter(([, target]) => target === id)
    .map(([source]) => source);
}

export const concernsOfMode = (modeId: string): string[] =>
  sourcesOf('concern', 'mode', modeId);

export const concernsOfSchema = (schemaId: string): string[] =>
  sourcesOf('concern', 'schema', schemaId);

export type NoteTarget = 'mode' | 'schema' | 'technique' | 'concern';

/** Заметки, которые называют режим, схему, технику или запрос (KbLink from: 'note'). */
export const notesLinkingTo = (to: NoteTarget, id: string): string[] =>
  sourcesOf('note', to, id);
