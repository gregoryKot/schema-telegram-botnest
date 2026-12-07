// Снимок статистики поисковиков для /stats и вкладки «Поисковики» админки: cron
// раз в сутки кладёт его в bookingSetting. Контракт продублирован в
// shared/src/analytics/searchEngines.ts — сверка search-console.types.parity.spec.ts.
export const SEARCH_SITES = ['schemehappens.ru', 'kotlarewski.gr'] as const;
export const SNAPSHOT_KEY = 'search-console:snapshot';

export type SearchSource = 'yandex' | 'google' | 'bing';

export interface TopQuery {
  query: string;
  shows: number;
  clicks: number;
}

export interface SiteStats {
  site: string;
  /** Сайта нет в аккаунте источника или он не готов; причина — в note. */
  missing?: boolean;
  note?: string;
  indexed: number | null;
  crawlErrors: number | null;
  shows7: number | null;
  clicks7: number | null;
  shows28: number | null;
  clicks28: number | null;
  top: TopQuery[];
}

export interface SourceSnapshot {
  source: SearchSource;
  status: 'ok' | 'no-key' | 'error';
  error?: string;
  sites: SiteStats[];
}

export interface SearchSnapshot {
  fetchedAt: string;
  sources: SourceSnapshot[];
}

/** Пробы самопроверки, относящиеся к поисковикам, в порядке показа. */
export const SEARCH_PROBE_IDS = [
  'indexNow',
  'yandex-webmaster',
  'google-search-console',
  'bing-webmaster',
] as const;

export interface AdminSearchProbe {
  id: string;
  title: string;
  ok: boolean;
  detail: string;
}

/** Ответ GET /api/analytics/admin/search-engines. */
export interface AdminSearchEngines {
  snapshot: SearchSnapshot | null;
  /** Имена env-переменных, которых нет в окружении. */
  missingKeys: string[];
  /** Только пробы из SEARCH_PROBE_IDS, которые уже бежали. */
  probes: AdminSearchProbe[];
  /** Unix ms последнего прогона самопроверки или null. */
  probesRanAt: number | null;
}

export function emptySite(site: string, note?: string): SiteStats {
  return {
    site,
    ...(note ? { missing: true, note } : {}),
    indexed: null,
    crawlErrors: null,
    shows7: null,
    clicks7: null,
    shows28: null,
    clicks28: null,
    top: [],
  };
}

/** Конечное число или числовая строка (Яндекс отдаёт count строкой), иначе null. */
export function num(v: unknown): number | null {
  const n = typeof v === 'string' && v.trim() !== '' ? Number(v) : v;
  return typeof n === 'number' && Number.isFinite(n) ? n : null;
}

export const utcDay = (d: Date): string => d.toISOString().slice(0, 10);
export const addDays = (d: Date, n: number): Date =>
  new Date(d.getTime() + n * 86_400_000);

/** Окна 7 и 28 дней, заканчивающиеся вчера (UTC): сегодняшние данные неполны. */
export function dayRanges(now: Date) {
  const end = addDays(now, -1);
  return {
    to: utcDay(end),
    from7: utcDay(addDays(end, -6)),
    from28: utcDay(addDays(end, -27)),
  };
}

type Env = Record<string, string | undefined>;

/** Ключи источников из окружения; пусто — null. */
export function searchKeys(env?: Env): Record<SearchSource, string | null> {
  const clean = (v: string | undefined) => v?.trim() || null;
  return {
    yandex: clean(
      env ? env.YANDEX_WEBMASTER_TOKEN : process.env.YANDEX_WEBMASTER_TOKEN,
    ),
    google: clean(
      env
        ? env.GOOGLE_SEARCH_CONSOLE_KEY
        : process.env.GOOGLE_SEARCH_CONSOLE_KEY,
    ),
    bing: clean(
      env ? env.BING_WEBMASTER_API_KEY : process.env.BING_WEBMASTER_API_KEY,
    ),
  };
}

export const SOURCE_ENV: Record<SearchSource, string> = {
  yandex: 'YANDEX_WEBMASTER_TOKEN',
  google: 'GOOGLE_SEARCH_CONSOLE_KEY',
  bing: 'BING_WEBMASTER_API_KEY',
};
