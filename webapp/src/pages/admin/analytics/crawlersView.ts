import type { AdminCrawlers } from '../../../../../shared/src/analytics/crawlers';
import { pluralRu } from '../../../../../shared/src/utils/pluralRu';
import { num, row, type CrawlerRow } from './crawlerRow';

export { filesWord, pagesWord, type CrawlerRow } from './crawlerRow';

// Блок «Роботы» вкладки «Поиск и роботы»: сводка и топ строк; сама строка — в crawlerRow.ts.

/** Сколько строк роботов видно сразу; остальные — под свёрткой. */
export const TOP_BOTS = 4;

export interface CrawlersView {
  pages: number;
  files: number;
  rows: CrawlerRow[];
  /** Первые TOP_BOTS строк. */
  top: CrawlerRow[];
  rest: CrawlerRow[];
  /** Красное из скрытых строк: поднимается наверх. */
  hiddenAlarms: CrawlerRow[];
  /** Роботов, прочитавших хотя бы одну страницу. */
  readers: number;
  /** Читающий больше всех, если читал хоть что-то. */
  leader: string;
  /** «не найдено» и «переадресовано» по роботам — для свёртки. */
  minor: { name: string; text: string }[];
  /** «123 страницы прочитали 2 робота. Больше всех — Яндекс.» */
  summary: string;
}

const robotsWord = (n: number) => `${num(n)} ${pluralRu(n, 'робот', 'робота', 'роботов')}`;
export const restLabel = (n: number) => `Ещё ${robotsWord(n)} и служебные файлы`;

/** Сводка и строки по роботам; порядок — как прислал сервер (по прочитанным страницам). */
export function crawlersView(data: AdminCrawlers): CrawlersView {
  const pre = data.bots.map((b) => row(b, 0));
  const max = Math.max(0, ...pre.map((r) => r.pages));
  const rows = data.bots.map((b) => row(b, max));
  const pages = rows.reduce((a, r) => a + r.pages, 0);
  const readers = rows.filter((r) => r.pages > 0).length;
  const leader = rows[0]?.pages > 0 ? rows[0].name : '';
  const rest = rows.slice(TOP_BOTS);
  return {
    pages,
    files: rows.reduce((a, r) => a + r.files, 0),
    rows,
    top: rows.slice(0, TOP_BOTS),
    rest,
    hiddenAlarms: rest.filter((r) => r.alarm),
    readers,
    leader,
    minor: rows.filter((r) => r.problems).map((r) => ({ name: r.name, text: r.problems })),
    summary: readers === 0
      ? 'Страницы не читал ни один робот, только файлы.'
      : `${num(pages)} ${pluralRu(pages, 'страницу', 'страницы', 'страниц')} ${pluralRu(readers, 'прочитал', 'прочитали', 'прочитали')} ${robotsWord(readers)}. Больше всех — ${leader}.`,
  };
}
