// Яндекс.Вебмастер API v4: страницы в поиске, проблемы, запросы, показы и клики.
import {
  SEARCH_SITES,
  dayRanges,
  emptySite,
  num,
  type SiteStats,
  type SourceSnapshot,
  type TopQuery,
} from './search-console.types';
import {
  SearchApiError,
  describeError,
  errorSnapshot,
  requestJson,
  type ClientDeps,
} from './http';

const BASE = 'https://api.webmaster.yandex.net';
const NOT_READY: Record<string, string> = {
  HOST_NOT_VERIFIED: 'сайт не подтверждён в Вебмастере',
  HOST_NOT_INDEXED: 'Яндекс ещё не проиндексировал сайт',
  HOST_NOT_LOADED: 'Яндекс ещё не загрузил данные сайта',
};

type Json = Record<string, unknown>;
const obj = (v: unknown): Json =>
  v && typeof v === 'object' ? (v as Json) : {};

export function parseUserId(json: unknown): number | null {
  return num(obj(json).user_id);
}

function hostOf(url: string): string | null {
  try {
    return new URL(url).hostname;
  } catch {
    return null;
  }
}

/** host_id нужного сайта: подтверждённый и https — в приоритете. */
export function pickHostId(json: unknown, site: string): string | null {
  const hosts = obj(json).hosts;
  if (!Array.isArray(hosts)) return null;
  let best: { id: string; score: number } | null = null;
  for (const h of hosts.map(obj)) {
    const id = typeof h.host_id === 'string' ? h.host_id : null;
    const url = typeof h.ascii_host_url === 'string' ? h.ascii_host_url : '';
    const hostname = hostOf(url) ?? id?.split(':')[1] ?? '';
    if (!id || hostname !== site) continue;
    const score =
      (h.verified === true ? 2 : 0) + (url.startsWith('https') ? 1 : 0);
    if (!best || score > best.score) best = { id, score };
  }
  return best?.id ?? null;
}

export function parseSummary(json: unknown): {
  indexed: number | null;
  crawlErrors: number | null;
} {
  const j = obj(json);
  const p = obj(j.site_problems);
  const fatal = num(p.FATAL);
  const critical = num(p.CRITICAL);
  return {
    indexed: num(j.searchable_pages_count),
    crawlErrors:
      fatal === null && critical === null
        ? null
        : (fatal ?? 0) + (critical ?? 0),
  };
}

export function parsePopular(json: unknown): TopQuery[] {
  const queries = obj(json).queries;
  if (!Array.isArray(queries)) return [];
  return queries.map(obj).flatMap((q) => {
    if (typeof q.query_text !== 'string') return [];
    const ind = obj(q.indicators);
    return [
      {
        query: q.query_text,
        shows: Math.round(num(ind.TOTAL_SHOWS) ?? 0),
        clicks: Math.round(num(ind.TOTAL_CLICKS) ?? 0),
      },
    ];
  });
}

/** Сумма точек ряда с даты `fromDay` (дата ряда — «YYYY-MM-DD…»); нет ряда — null. */
export function sumHistory(
  json: unknown,
  indicator: string,
  fromDay: string,
): number | null {
  const series = obj(obj(json).indicators)[indicator];
  if (!Array.isArray(series)) return null;
  let sum = 0;
  for (const p of series.map(obj)) {
    if (typeof p.date === 'string' && p.date.slice(0, 10) >= fromDay)
      sum += num(p.value) ?? 0;
  }
  return Math.round(sum);
}

export async function fetchYandexSnapshot(
  token: string,
  deps: ClientDeps = {},
): Promise<SourceSnapshot> {
  const now = deps.now?.() ?? new Date();
  const { to, from7, from28 } = dayRanges(now);
  const get = (path: string) =>
    requestJson(deps, `${BASE}${path}`, {
      headers: { Authorization: `OAuth ${token}` },
    });
  const indicators = (...names: string[]) =>
    names.map((n) => `query_indicator=${n}`).join('&');
  const period = `date_from=${from28}&date_to=${to}`;
  try {
    const uid = parseUserId(await get('/v4/user'));
    if (uid === null) throw new Error('Яндекс не вернул user_id');
    const hosts = await get(`/v4/user/${uid}/hosts`);
    const sites = await Promise.all(
      SEARCH_SITES.map(async (site): Promise<SiteStats> => {
        const hostId = pickHostId(hosts, site);
        if (!hostId) return emptySite(site, 'нет в аккаунте Вебмастера');
        const base = `/v4/user/${uid}/hosts/${encodeURIComponent(hostId)}`;
        try {
          const [summary, popular, history] = await Promise.all([
            get(`${base}/summary`),
            get(
              `${base}/search-queries/popular?order_by=TOTAL_SHOWS&` +
                `${indicators('TOTAL_SHOWS', 'TOTAL_CLICKS')}&${period}&limit=5`,
            ),
            get(
              `${base}/search-queries/all/history?` +
                `${indicators('TOTAL_SHOWS', 'TOTAL_CLICKS')}&${period}`,
            ),
          ]);
          return {
            site,
            ...parseSummary(summary),
            shows7: sumHistory(history, 'TOTAL_SHOWS', from7),
            clicks7: sumHistory(history, 'TOTAL_CLICKS', from7),
            shows28: sumHistory(history, 'TOTAL_SHOWS', from28),
            clicks28: sumHistory(history, 'TOTAL_CLICKS', from28),
            top: parsePopular(popular).slice(0, 5),
          };
        } catch (e) {
          const why = e instanceof SearchApiError && e.status === 404 && e.code;
          if (why && NOT_READY[why]) return emptySite(site, NOT_READY[why]);
          throw e;
        }
      }),
    );
    return { source: 'yandex', status: 'ok', sites };
  } catch (e) {
    const msg =
      e instanceof SearchApiError && e.status === 401
        ? 'токен отклонён (истёк? живёт 6 мес.)'
        : describeError(e, [token]);
    return errorSnapshot('yandex', msg);
  }
}

/** Для пробы: user_id владельца токена (ответ 401 летит наружу). */
export async function yandexUserId(
  token: string,
  deps: ClientDeps = {},
): Promise<number | null> {
  return parseUserId(
    await requestJson(deps, `${BASE}/v4/user`, {
      headers: { Authorization: `OAuth ${token}` },
    }),
  );
}
