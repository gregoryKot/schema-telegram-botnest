// Контракт блока «Роботы» во вкладке «Поиск и роботы» админки:
// GET /api/analytics/admin/crawlers. Бэкенд — CrawlerMetricsService.adminData
// (src/bot/crawler-metrics.service.ts), сверка — src/bot/crawler-metrics.parity.spec.ts.

/** Раздел сайта, куда пришёл робот; совпадает с CRAWLER_PAGES. */
export type AdminCrawlerPage =
  | 'home'
  | 'articles'
  | 'tests'
  | 'service'
  | 'render'
  | 'other';

export interface AdminCrawlerBot {
  bot: string;
  /** Кто это простыми словами: «ChatGPT: поиск». */
  label: string;
  hits: number;
  pages: Record<AdminCrawlerPage, number>;
  /** Из них на визитке kotlarewski.gr. */
  practice: number;
  redirect: number;
  limited: number;
  missing: number;
  error: number;
}

/** Ответ GET /api/analytics/admin/crawlers. */
export interface AdminCrawlers {
  days: number;
  /** По убыванию прочитанных страниц. */
  bots: AdminCrawlerBot[];
}
