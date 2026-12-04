// Bing Webmaster API: показы, клики, топ запросов, страницы в индексе.
import {
  SEARCH_SITES,
  addDays,
  emptySite,
  num,
  type SiteStats,
  type SourceSnapshot,
  type TopQuery,
} from './search-console.types';
import {
  describeError,
  errorSnapshot,
  requestJson,
  type ClientDeps,
} from './http';

const BASE = 'https://ssl.bing.com/webmaster/api.svc/json';
type Json = Record<string, unknown>;
const obj = (v: unknown): Json =>
  v && typeof v === 'object' ? (v as Json) : {};
const rows = (json: unknown): Json[] => {
  const d = obj(json).d;
  return Array.isArray(d) ? d.map(obj) : [];
};

/** «/Date(1316156400000-0700)/» → миллисекунды (смещение зоны не нужно). */
export function parseBingDate(v: unknown): number | null {
  const m = typeof v === 'string' ? /\/Date\((-?\d+)/.exec(v) : null;
  return m ? Number(m[1]) : null;
}

export function bingUrl(method: string, key: string, siteUrl?: string): string {
  const site = siteUrl ? `siteUrl=${encodeURIComponent(siteUrl)}&` : '';
  return `${BASE}/${method}?${site}apikey=${encodeURIComponent(key)}`;
}

/** Адрес сайта в аккаунте Bing (как записан там) по имени хоста. */
export function parseUserSites(json: unknown, host: string): string | null {
  const found = rows(json).find((r) => {
    try {
      return typeof r.Url === 'string' && new URL(r.Url).hostname === host;
    } catch {
      return false;
    }
  });
  return typeof found?.Url === 'string' ? found.Url : null;
}

/** Суммы показов и кликов по дням, начиная с `fromMs`. */
export function sumTraffic(
  json: unknown,
  fromMs: number,
): { shows: number; clicks: number } {
  let shows = 0;
  let clicks = 0;
  for (const r of rows(json)) {
    const at = parseBingDate(r.Date);
    if (at === null || at < fromMs) continue;
    shows += num(r.Impressions) ?? 0;
    clicks += num(r.Clicks) ?? 0;
  }
  return { shows, clicks };
}

/** Недельные строки сворачиваются по запросу; топ по показам. */
export function parseTopQueries(
  json: unknown,
  fromMs: number,
  limit = 5,
): TopQuery[] {
  const by = new Map<string, TopQuery>();
  for (const r of rows(json)) {
    const at = parseBingDate(r.Date);
    if (typeof r.Query !== 'string' || at === null || at < fromMs) continue;
    const t = by.get(r.Query) ?? { query: r.Query, shows: 0, clicks: 0 };
    t.shows += num(r.Impressions) ?? 0;
    t.clicks += num(r.Clicks) ?? 0;
    by.set(r.Query, t);
  }
  return [...by.values()].sort((a, b) => b.shows - a.shows).slice(0, limit);
}

// Ошибки обхода — сумма CrawlErrors и ответов 4xx/5xx: это то, что робот не смог взять.
export function parseCrawl(json: unknown): {
  indexed: number | null;
  crawlErrors: number | null;
} {
  const last = rows(json)
    .map((r) => ({ r, at: parseBingDate(r.Date) }))
    .filter((x) => x.at !== null)
    .sort((a, b) => (b.at as number) - (a.at as number))[0]?.r;
  if (!last) return { indexed: null, crawlErrors: null };
  return {
    indexed: num(last.InIndex),
    crawlErrors:
      (num(last.CrawlErrors) ?? 0) +
      (num(last.Code4xx) ?? 0) +
      (num(last.Code5xx) ?? 0),
  };
}

export async function bingUserSites(
  key: string,
  deps: ClientDeps = {},
): Promise<unknown> {
  return requestJson(deps, bingUrl('GetUserSites', key));
}

export async function fetchBingSnapshot(
  key: string,
  deps: ClientDeps = {},
): Promise<SourceSnapshot> {
  const now = deps.now?.() ?? new Date();
  const from7 = addDays(now, -7).getTime();
  const from28 = addDays(now, -28).getTime();
  try {
    const mine = await bingUserSites(key, deps);
    const sites = await Promise.all(
      SEARCH_SITES.map(async (site): Promise<SiteStats> => {
        const siteUrl = parseUserSites(mine, site);
        if (!siteUrl) return emptySite(site, 'нет в аккаунте Bing Webmaster');
        const get = (m: string) => requestJson(deps, bingUrl(m, key, siteUrl));
        const [traffic, queries, crawl] = await Promise.all([
          get('GetRankAndTrafficStats'),
          get('GetQueryStats'),
          get('GetCrawlStats'),
        ]);
        const t7 = sumTraffic(traffic, from7);
        const t28 = sumTraffic(traffic, from28);
        return {
          site,
          ...parseCrawl(crawl),
          shows7: t7.shows,
          clicks7: t7.clicks,
          shows28: t28.shows,
          clicks28: t28.clicks,
          top: parseTopQueries(queries, from28),
        };
      }),
    );
    return { source: 'bing', status: 'ok', sites };
  } catch (e) {
    return errorSnapshot('bing', describeError(e, [key]));
  }
}
