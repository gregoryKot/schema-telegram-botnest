// Запросы и заметки «Для терапевта» → режимы, схемы, техники: обратная сторона для их листов.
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

/** Заметки, которые называют режим, схему или технику (KbLink from: 'note'). */
export const notesLinkingTo = (
  to: 'mode' | 'schema' | 'technique',
  id: string,
): string[] => sourcesOf('note', to, id);
