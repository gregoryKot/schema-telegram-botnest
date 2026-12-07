// «Источники» листа человеческим видом: из строки `sources` — книги с полки (sources.ts) с главами,
// без меток страницы («бокс 13.3», «табл.», «рис.», «прил.»): они нужны при сверке, не читателю.
import { citationParts, shelfPart } from './shelfCitations';

export interface SourceRow {
  /** Название книги с полки; у ссылки не с полки — она сама («Линехан, 1993»). */
  title: string;
  /** Авторы — тихой строкой под названием. */
  by?: string;
  /** Где в книге: «гл. 1–12», «модуль 2». */
  where?: string;
}

/** Что из места в книге читателю показывают: главы, модули, разделы, части; остальное — метки страницы. */
const KEEP = /^(гл\.|глав|модул|разд\.|раздел|ч\.|част|введение|предислови)/i;
const BARE = /^[\d.–-]+$/;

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
  for (const part of citationParts(sources)) {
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
