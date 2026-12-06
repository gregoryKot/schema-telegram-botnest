import type { AdminCrawlerBot, AdminCrawlerPage, AdminCrawlers } from '../../../../../shared/src/analytics/crawlers';
import { pluralRu } from '../../../../../shared/src/utils/pluralRu';

// Блок «Роботы» вкладки «Поиск и роботы»: страница — то, что читает человек;
// файл — то, что робот, как браузер, догружает к ней (те же группы, что в /stats).

const READ: AdminCrawlerPage[] = ['home', 'articles', 'tests', 'other'];
const PAGE_LABEL: Record<AdminCrawlerPage, string> = {
  home: 'главная', articles: 'статьи', tests: 'тесты', other: 'другие', render: 'оформление', service: 'robots.txt и карта сайта',
};

const num = (n: number) => n.toLocaleString('ru-RU');
export const pagesWord = (n: number) => `${num(n)} ${pluralRu(n, 'страница', 'страницы', 'страниц')}`;
export const filesWord = (n: number) => `${num(n)} ${pluralRu(n, 'файл', 'файла', 'файлов')}`;

export interface CrawlerRow {
  bot: string;
  /** «ChatGPT» из подписи «ChatGPT: поиск». */
  name: string;
  /** «поиск»; пусто, если подпись без двоеточия. */
  role: string;
  pages: number;
  files: number;
  /** Доля страниц от самого читающего робота, 0–100: длина полосы. */
  pct: number;
  /** «главная 105 · статьи 18»; пусто — страниц не читал. */
  read: string;
  /** «не найдено 3 · переадресовано 2»; пусто — всё отдано. */
  problems: string;
  /** Есть отказы или ошибки сервера — стоит проверить. */
  alarm: boolean;
}

export interface CrawlersView {
  pages: number;
  files: number;
  rows: CrawlerRow[];
}

function row(b: AdminCrawlerBot, maxPages: number): CrawlerRow {
  const pages = READ.reduce((a, p) => a + b.pages[p], 0);
  const read = READ.filter((p) => b.pages[p] > 0).map((p) => `${PAGE_LABEL[p]} ${num(b.pages[p])}`);
  const problems = [
    b.missing > 0 ? `не найдено ${num(b.missing)}` : '',
    b.redirect > 0 ? `переадресовано ${num(b.redirect)}` : '',
    b.limited > 0 ? `отказ «слишком часто» ${num(b.limited)}` : '',
    b.error > 0 ? `ошибка сервера ${num(b.error)}` : '',
  ].filter(Boolean);
  const cut = b.label.indexOf(': ');
  return {
    bot: b.bot, name: cut > 0 ? b.label.slice(0, cut) : b.label, role: cut > 0 ? b.label.slice(cut + 2) : '', pages, files: b.pages.render + b.pages.service,
    pct: maxPages > 0 ? Math.round((pages / maxPages) * 100) : 0,
    read: read.join(' · '), problems: problems.join(' · '), alarm: b.limited + b.error > 0,
  };
}

/** Сводка и строки по роботам; порядок — как прислал сервер (по прочитанным страницам). */
export function crawlersView(data: AdminCrawlers): CrawlersView {
  const pre = data.bots.map((b) => row(b, 0));
  const max = Math.max(0, ...pre.map((r) => r.pages));
  const rows = data.bots.map((b) => row(b, max));
  return {
    pages: rows.reduce((a, r) => a + r.pages, 0),
    files: rows.reduce((a, r) => a + r.files, 0),
    rows,
  };
}
