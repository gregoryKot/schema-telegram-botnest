// Отправка в IndexNow. Не бросает: сбой сети или таймаут — status null.
import { INDEXNOW_ENDPOINTS } from './indexnow.config';

export interface IndexNowResult {
  endpoint: string;
  host: string;
  urls: number;
  /** HTTP-код площадки; null — запрос не дошёл (сеть, таймаут). */
  status: number | null;
  detail?: string;
}

export type IndexNowFetch = (
  url: string,
  init: RequestInit,
) => Promise<{ status: number }>;

const TIMEOUT_MS = 10_000;

/** Протокол: один запрос — один хост. */
export function groupByHost(urls: readonly string[]): Map<string, string[]> {
  const out = new Map<string, string[]>();
  for (const raw of urls) {
    let host: string;
    try {
      host = new URL(raw).host;
    } catch {
      continue;
    }
    const list = out.get(host) ?? [];
    if (!list.includes(raw)) list.push(raw);
    out.set(host, list);
  }
  return out;
}

/** 200/202 — принято; 403/422 — ключ не подтвердился или чужие адреса. */
export function isRejected(status: number | null): boolean {
  return status === 403 || status === 422;
}

export async function submitIndexNow(
  urls: readonly string[],
  key: string,
  fetchImpl: IndexNowFetch = fetch,
): Promise<IndexNowResult[]> {
  const jobs: Promise<IndexNowResult>[] = [];
  for (const [host, urlList] of groupByHost(urls)) {
    const body = JSON.stringify({
      host,
      key,
      keyLocation: `https://${host}/${key}.txt`,
      urlList,
    });
    for (const endpoint of INDEXNOW_ENDPOINTS) {
      jobs.push(
        fetchImpl(endpoint, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json; charset=utf-8' },
          body,
          signal: AbortSignal.timeout(TIMEOUT_MS),
        }).then(
          (r) => ({ endpoint, host, urls: urlList.length, status: r.status }),
          (e: unknown) => ({
            endpoint,
            host,
            urls: urlList.length,
            status: null,
            detail: String((e as Error)?.message ?? e).slice(0, 200),
          }),
        ),
      );
    }
  }
  return Promise.all(jobs);
}

/** Последняя отправка — для пробы самопроверки (probe-indexnow.ts). */
export const indexNowLast: { at: Date | null; results: IndexNowResult[] } = {
  at: null,
  results: [],
};
