// Google Search Console API: показы, клики, топ запросов. Страниц в индексе и
// ошибок обхода API не отдаёт — там null.
import { createSign } from 'node:crypto';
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

const TOKEN_URL = 'https://oauth2.googleapis.com/token';
const API = 'https://www.googleapis.com/webmasters/v3';
const SCOPE = 'https://www.googleapis.com/auth/webmasters.readonly';

export interface GoogleCreds {
  client_email: string;
  private_key: string;
}
type Json = Record<string, unknown>;
const obj = (v: unknown): Json =>
  v && typeof v === 'object' ? (v as Json) : {};

const tryJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** Ключ сервисного аккаунта: JSON как есть или он же в base64. */
export function parseServiceAccountKey(raw: string): GoogleCreds | null {
  const text = raw.trim();
  for (const c of [text, Buffer.from(text, 'base64').toString('utf8')]) {
    const j = obj(tryJson(c));
    if (typeof j.client_email === 'string' && typeof j.private_key === 'string')
      return {
        client_email: j.client_email,
        private_key: j.private_key.replace(/\\n/g, '\n'),
      };
  }
  return null;
}

const b64url = (v: string | Buffer) => Buffer.from(v).toString('base64url');

/** JWT RS256 для обмена на access_token. */
export function signJwt(creds: GoogleCreds, nowSec: number): string {
  const head = b64url(JSON.stringify({ alg: 'RS256', typ: 'JWT' }));
  const claims = b64url(
    JSON.stringify({
      iss: creds.client_email,
      scope: SCOPE,
      aud: TOKEN_URL,
      iat: nowSec,
      exp: nowSec + 3600,
    }),
  );
  const sig = createSign('RSA-SHA256')
    .update(`${head}.${claims}`)
    .sign(creds.private_key);
  return `${head}.${claims}.${b64url(sig)}`;
}

export async function googleAccessToken(
  creds: GoogleCreds,
  deps: ClientDeps = {},
): Promise<string> {
  const nowSec = Math.floor((deps.now?.() ?? new Date()).getTime() / 1000);
  const body = new URLSearchParams({
    grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer',
    assertion: signJwt(creds, nowSec),
  });
  const j = obj(
    await requestJson(deps, TOKEN_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: body.toString(),
    }),
  );
  if (typeof j.access_token !== 'string')
    throw new Error('Google не выдал access_token');
  return j.access_token;
}

export async function listGoogleSites(
  token: string,
  deps: ClientDeps = {},
): Promise<unknown> {
  return requestJson(deps, `${API}/sites`, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

/** Ресурс сайта: sc-domain:<host> в приоритете, иначе https://<host>/. */
export function pickSiteUrl(json: unknown, host: string): string | null {
  const entries = obj(json).siteEntry;
  if (!Array.isArray(entries)) return null;
  const ok = entries
    .map(obj)
    .filter(
      (e) =>
        typeof e.siteUrl === 'string' &&
        e.permissionLevel !== 'siteUnverifiedUser',
    )
    .map((e) => e.siteUrl as string);
  return (
    ok.find((u) => u === `sc-domain:${host}`) ??
    ok.find((u) => u === `https://${host}/`) ??
    null
  );
}

export function parseTotals(json: unknown): { shows: number; clicks: number } {
  const rows = obj(json).rows;
  const row = Array.isArray(rows) ? obj(rows[0]) : {};
  return {
    shows: Math.round(num(row.impressions) ?? 0),
    clicks: Math.round(num(row.clicks) ?? 0),
  };
}

export function parseTop(json: unknown): TopQuery[] {
  const rows = obj(json).rows;
  if (!Array.isArray(rows)) return [];
  return rows.map(obj).flatMap((r) => {
    const q: unknown = Array.isArray(r.keys) ? r.keys[0] : undefined;
    if (typeof q !== 'string') return [];
    return [
      {
        query: q,
        shows: Math.round(num(r.impressions) ?? 0),
        clicks: Math.round(num(r.clicks) ?? 0),
      },
    ];
  });
}

export async function fetchGoogleSnapshot(
  rawKey: string,
  deps: ClientDeps = {},
): Promise<SourceSnapshot> {
  const creds = parseServiceAccountKey(rawKey);
  if (!creds)
    return errorSnapshot('google', 'ключ не разобрать: нужен JSON или base64');
  const { to, from7, from28 } = dayRanges(deps.now?.() ?? new Date());
  try {
    const token = await googleAccessToken(creds, deps);
    const sitesJson = await listGoogleSites(token, deps);
    const sites = await Promise.all(
      SEARCH_SITES.map(async (site): Promise<SiteStats> => {
        const siteUrl = pickSiteUrl(sitesJson, site);
        if (!siteUrl)
          return emptySite(
            site,
            'сервисный аккаунт не добавлен в Search Console',
          );
        const query = (startDate: string, extra: object = {}) =>
          requestJson(
            deps,
            `${API}/sites/${encodeURIComponent(siteUrl)}/searchAnalytics/query`,
            {
              method: 'POST',
              headers: {
                Authorization: `Bearer ${token}`,
                'Content-Type': 'application/json',
              },
              body: JSON.stringify({ startDate, endDate: to, ...extra }),
            },
          );
        const [d7, d28, top] = await Promise.all([
          query(from7),
          query(from28),
          query(from28, { dimensions: ['query'], rowLimit: 5 }),
        ]);
        const t7 = parseTotals(d7);
        const t28 = parseTotals(d28);
        return {
          ...emptySite(site),
          shows7: t7.shows,
          clicks7: t7.clicks,
          shows28: t28.shows,
          clicks28: t28.clicks,
          top: parseTop(top).slice(0, 5),
        };
      }),
    );
    return { source: 'google', status: 'ok', sites };
  } catch (e) {
    const rejected =
      e instanceof SearchApiError && e.status >= 400 && e.status < 500;
    const msg = describeError(e, [rawKey, creds.private_key]);
    return errorSnapshot(
      'google',
      rejected ? `Google отклонил запрос или ключ (${msg})` : msg,
    );
  }
}
