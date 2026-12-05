// Контракт вкладки «Поисковики» в админке: снимок статистики Яндекса, Google и
// Bing (кладёт src/search-console) + пробы подключения. Копия на бэкенде —
// src/search-console/search-console.types.ts, сверка — search-console.types.parity.spec.ts.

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

export const SOURCE_ENV: Record<SearchSource, string> = {
  yandex: 'YANDEX_WEBMASTER_TOKEN',
  google: 'GOOGLE_SEARCH_CONSOLE_KEY',
  bing: 'BING_WEBMASTER_API_KEY',
};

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
