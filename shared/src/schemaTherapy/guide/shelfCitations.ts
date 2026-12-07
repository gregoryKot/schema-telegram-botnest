// Ссылки на книги полки в тексте: метка «[А, гл. 1; Б, гл. 2]» делится по «;», у части — книга и место.
import { GUIDE_SOURCES, type GuideSource } from './sources';

const SHELF = new Map(
  GUIDE_SOURCES.flatMap((s) =>
    [s.key, ...(s.aliases ?? [])].map((l) => [l, s] as const),
  ),
);
const LABELS = [...SHELF.keys()].sort((a, b) => b.length - a.length);

/** Метка полки в начале ссылки и остаток; не с полки — null. */
export function shelfPart(
  part: string,
): { source: GuideSource; rest: string } | null {
  const label = LABELS.find(
    (l) => part.startsWith(l) && /^(,|$)/.test(part.slice(l.length)),
  );
  return label
    ? { source: SHELF.get(label)!, rest: part.slice(label.length) }
    : null;
}

/** Части меток в тексте: «[А, гл. 1; Б, гл. 2]» → ['А, гл. 1', 'Б, гл. 2']. */
export function citationParts(text: string): string[] {
  return [...text.matchAll(/\[([^[\]]+)\]/g)].flatMap(([, inner]) =>
    inner
      .split(';')
      .map((p) => p.trim())
      .filter(Boolean),
  );
}

/** Ссылки на книги полки в тексте, составная метка — по частям; ссылка не с полки пропускается. */
export function shelfCitations(
  text: string,
): { source: GuideSource; rest: string }[] {
  return citationParts(text).flatMap((p) => shelfPart(p) ?? []);
}
