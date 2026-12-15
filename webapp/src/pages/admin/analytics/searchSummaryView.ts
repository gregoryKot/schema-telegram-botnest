import {
  type AdminSearchEngines, type SearchSource, type SiteStats, type TopQuery,
} from '../../../../../shared/src/analytics/searchEngines';
import { pluralRu } from '../../../../../shared/src/utils/pluralRu';
import { num } from './crawlerRow';
import { SOURCE_CARDS, sourceView } from './searchEnginesView';

// Вкладка «Поиск и роботы», вид «сводка и таблица»: главное число, сравнение
// поисковиков, запросы, индекс, подключения. Неизвестное — слово, не «—» и не 0.

export const SITES = ['schemehappens.ru', 'kotlarewski.gr'] as const;
export const ENGINE_NAME: Record<SearchSource, string> = { yandex: 'Яндекс', google: 'Google', bing: 'Bing' };

export const clicksWord = (n: number) => `${num(n)} ${pluralRu(n, 'переход', 'перехода', 'переходов')}`;
export const showsWord = (n: number) => `${num(n)} ${pluralRu(n, 'показ', 'показа', 'показов')}`;

export interface Trend { kind: 'up' | 'down' | 'flat'; text: string; sign: '▲' | '▼' | '●'; base: number }

/** Эта неделя против средней из предыдущих трёх ((28 − 7) / 3); меньше 10% — «как обычно». */
export function trend(c7: number, c28: number): Trend {
  const base = (c28 - c7) / 3;
  if (base < 5 && c7 < 5) return { kind: 'flat', sign: '●', text: 'пока мало данных', base };
  const d = base > 0 ? (c7 - base) / base : 1;
  if (Math.abs(d) < 0.1) return { kind: 'flat', sign: '●', text: 'как обычно', base };
  const pct = Math.round(Math.abs(d) * 100);
  return d > 0
    ? { kind: 'up', sign: '▲', text: `на ${pct}% больше обычного`, base }
    : { kind: 'down', sign: '▼', text: `на ${pct}% меньше обычного`, base };
}

export type Cell = { kind: 'data'; site: SiteStats } | { kind: 'none' };
export interface EngineRow { id: SearchSource; name: string; cells: Cell[] }

const DASHLESS = (t: string) => t.replace(/^— /, '');

/** Таблица «поисковик × сайт» и причины пустых ячеек (одной строкой каждая). */
export function engineRows(data: AdminSearchEngines): { rows: EngineRow[]; reasons: string[] } {
  const reasons: string[] = [];
  const rows = SOURCE_CARDS.map(({ id }): EngineRow => {
    const v = sourceView(data, id);
    const name = ENGINE_NAME[id];
    if (v.kind === 'note') {
      if (data.snapshot) reasons.push(`${name}: ${DASHLESS(v.text)}.`);
      return { id, name, cells: SITES.map(() => ({ kind: 'none' })) };
    }
    const cells = SITES.map((site): Cell => {
      const s = v.sites.find((x) => x.site === site);
      if (s && !s.missing) return { kind: 'data', site: s };
      reasons.push(`${name}, ${site}: ${s?.note ?? 'сайта нет в аккаунте'}.`);
      return { kind: 'none' };
    });
    return { id, name, cells };
  });
  if (!data.snapshot) reasons.push('Снимок появится после ночного обновления.');
  return { rows, reasons };
}

const sumKnown = (xs: (number | null)[]): number | null => {
  const k = xs.filter((x): x is number => x !== null);
  return k.length ? k.reduce((a, b) => a + b, 0) : null;
};
const cellsOf = (rows: EngineRow[], col: number) => rows.flatMap((r) => (r.cells[col].kind === 'data' ? [(r.cells[col] as { site: SiteStats }).site] : []));

export interface SiteTotal { site: string; clicks: number | null; trend: Trend | null }
export interface EngineShare { id: SearchSource; name: string; clicks: number; pct: number }
export interface SearchSummary {
  /** null — ни один источник цифр не дал. */
  clicks: number | null;
  trend: Trend | null;
  shares: EngineShare[];
  totals: SiteTotal[];
}

function totalOf(sites: SiteStats[]): { c7: number | null; trend: Trend | null } {
  // Тренд — только по сайтам, где известны обе цифры: иначе недели считаются по разным наборам.
  const both = sites.filter((s) => s.clicks7 !== null && s.clicks28 !== null);
  const c7 = sumKnown(sites.map((s) => s.clicks7));
  const t = both.length ? trend(both.reduce((a, s) => a + (s.clicks7 as number), 0), both.reduce((a, s) => a + (s.clicks28 as number), 0)) : null;
  return { c7, trend: t };
}

export function searchSummary(rows: EngineRow[]): SearchSummary {
  const all = SITES.flatMap((_, i) => cellsOf(rows, i));
  const total = totalOf(all);
  const shares = rows.flatMap((r) => {
    const c = sumKnown(r.cells.flatMap((x) => (x.kind === 'data' ? [x.site.clicks7] : [])));
    return c && total.c7 ? [{ id: r.id, name: r.name, clicks: c, pct: Math.round((c / total.c7) * 100) }] : [];
  });
  const totals = SITES.map((site, i) => {
    const t = totalOf(cellsOf(rows, i));
    return { site, clicks: t.c7, trend: t.trend };
  });
  return { clicks: total.c7, trend: total.trend, shares, totals };
}

export interface MergedQuery extends TopQuery { clicksText: string; showsText: string }

/** Запросы сайта, слитые по всем поисковикам: сумма по одному тексту, больше показов — выше. */
export function mergeQueries(data: AdminSearchEngines, site: string): MergedQuery[] {
  const acc = new Map<string, TopQuery>();
  for (const src of data.snapshot?.sources ?? []) {
    if (src.status !== 'ok') continue;
    for (const s of src.sites) {
      if (s.site !== site || s.missing) continue;
      for (const q of s.top) {
        const key = q.query.trim().toLowerCase();
        const cur = acc.get(key);
        if (cur) { cur.shows += q.shows; cur.clicks += q.clicks; } else acc.set(key, { query: q.query.trim(), shows: q.shows, clicks: q.clicks });
      }
    }
  }
  return [...acc.values()]
    .sort((a, b) => b.shows - a.shows || b.clicks - a.clicks || a.query.localeCompare(b.query, 'ru'))
    .map((q) => ({ ...q, showsText: showsWord(q.shows), clicksText: `${num(q.clicks)} перех.` }));
}

export interface IndexLine { site: string; indexed: string; errors: string; bad: boolean }
export interface IndexRow { name: string; lines: IndexLine[] }

/** «Видят ли сайты поисковики»: страниц в индексе и ошибок обхода; пустое — словом. */
export function indexView(rows: EngineRow[]): { rows: IndexRow[]; alerts: string[] } {
  const alerts: string[] = [];
  const out = rows.map((r): IndexRow => ({
    name: r.name,
    lines: r.cells.flatMap((c, i): IndexLine[] => {
      if (c.kind === 'none') return [];
      const s = c.site;
      const bad = (s.crawlErrors ?? 0) > 0;
      if (bad) alerts.push(`${r.name} нашёл ${num(s.crawlErrors as number)} ${pluralRu(s.crawlErrors as number, 'ошибку', 'ошибки', 'ошибок')} обхода на ${SITES[i]}. Подробности — в кабинете вебмастера.`);
      return [{
        site: SITES[i],
        indexed: s.indexed === null ? 'не отдаёт' : num(s.indexed),
        errors: s.crawlErrors === null ? 'не отдаёт' : num(s.crawlErrors),
        bad,
      }];
    }),
  }));
  return { rows: out, alerts };
}
