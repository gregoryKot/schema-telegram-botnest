// «Источники» листа человеческим видом: из строки `sources` — книги с полки (sources.ts) с главами,
// без меток страницы («бокс 13.3», «табл.», «рис.», «прил.»): они нужны при сверке, не читателю.
import { GUIDE_SOURCES, type GuideSource } from './sources';

export interface SourceRow {
  /** Название книги с полки; у ссылки не с полки — она сама («Линехан, 1993»). */
  title: string;
  /** Авторы — тихой строкой под названием. */
  by?: string;
  /** Где в книге: «гл. 1–12», «модуль 2». */
  where?: string;
}

const SHELF = new Map(
  GUIDE_SOURCES.flatMap((s) =>
    [s.key, ...(s.aliases ?? [])].map((l) => [l, s] as const),
  ),
);
const LABELS = [...SHELF.keys()].sort((a, b) => b.length - a.length);

/** Что из места в книге читателю показывают: главы, модули, разделы, части; остальное — метки страницы. */
const KEEP = /^(гл\.|глав|модул|разд\.|раздел|ч\.|част|введение|предислови)/i;
const BARE = /^[\d.–-]+$/;

/** Метка полки в начале ссылки и остаток; не с полки — null. */
function shelfPart(part: string): { source: GuideSource; rest: string } | null {
  const label = LABELS.find(
    (l) => part.startsWith(l) && /^(,|$)/.test(part.slice(l.length)),
  );
  return label
    ? { source: SHELF.get(label)!, rest: part.slice(label.length) }
    : null;
}

/** «гл. 13, бокс 13.3, табл. 1.1» → ['гл. 13']; номер без слова продолжает то, что перед ним («гл. 5, 9»). */
function places(rest: string): string[] {
  const kept: string[] = [];
  let keeping: boolean | null = null;
  for (const token of rest
    .split(',')
    .map((t) => t.trim())
    .filter(Boolean)) {
    if (BARE.test(token)) {
      if (keeping === null) kept.push(`разд. ${token}`);
      else if (keeping) kept.push(token);
      keeping ??= true;
    } else {
      keeping = KEEP.test(token);
      if (keeping) kept.push(token);
    }
  }
  return kept;
}

/**
 * Строка `sources` записи → книги по порядку появления (одна книга — одна строка, места склеены) и
 * `other` — библиография вне квадратных скобок, как записана.
 */
export function sourceRows(sources: string): {
  books: SourceRow[];
  other: string;
} {
  const rows = new Map<string, { row: SourceRow; where: string[] }>();
  for (const [, inner] of sources.matchAll(/\[([^[\]]+)\]/g)) {
    for (const part of inner
      .split(';')
      .map((p) => p.trim())
      .filter(Boolean)) {
      const shelf = shelfPart(part);
      const key = shelf ? shelf.source.key : part;
      if (!rows.has(key)) {
        const row: SourceRow = shelf
          ? {
              title: shelf.source.title ?? shelf.source.key,
              by: shelf.source.author,
            }
          : { title: part };
        rows.set(key, { row, where: [] });
      }
      if (shelf)
        rows
          .get(key)!
          .where.push(
            ...places(shelf.rest).filter(
              (p) => !rows.get(key)!.where.includes(p),
            ),
          );
    }
  }
  const other = sources
    .replace(/\[[^[\]]+\]/g, '')
    .replace(/(\s*,)+\s*$/, '')
    .replace(/^(\s*,)+\s*/, '')
    .replace(/,(\s*,)+/g, ',')
    .trim();
  return {
    books: [...rows.values()].map(({ row, where }) =>
      where.length ? { ...row, where: where.join(', ') } : row,
    ),
    other,
  };
}
