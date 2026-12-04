import { type SearchSource } from './search-console.types';

export type FetchLike = typeof fetch;
export interface ClientDeps {
  fetchImpl?: FetchLike;
  now?: () => Date;
}

const TIMEOUT_MS = 15_000;

/** Ошибка ответа площадки: статус и код из тела, без URL (в нём ключ Bing). */
export class SearchApiError extends Error {
  constructor(
    readonly status: number,
    readonly code?: string,
  ) {
    super(`HTTP ${status}${code ? ` ${code}` : ''}`);
  }
}

function errorCode(body: unknown): string | undefined {
  const b = body as Record<string, unknown> | null;
  if (!b || typeof b !== 'object') return undefined;
  const nested = (b.error as Record<string, unknown> | undefined)?.status;
  const c = b.error_code ?? nested ?? b.error;
  return typeof c === 'string' ? c.slice(0, 60) : undefined;
}

export async function requestJson(
  deps: ClientDeps,
  url: string,
  init: RequestInit = {},
): Promise<unknown> {
  const res = await (deps.fetchImpl ?? fetch)(url, {
    ...init,
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
  const text = await res.text();
  let body: unknown;
  try {
    body = JSON.parse(text);
  } catch {
    body = undefined;
  }
  if (!res.ok) throw new SearchApiError(res.status, errorCode(body));
  if (body === undefined) throw new SearchApiError(res.status, 'не JSON');
  return body;
}

/** Короткий текст ошибки источника: ≤200 знаков, секреты вырезаны. */
export function describeError(e: unknown, secrets: string[]): string {
  let msg = e instanceof Error ? e.message : String(e);
  for (const s of secrets) if (s.length > 3) msg = msg.split(s).join('***');
  return msg.slice(0, 200) || 'ошибка';
}

export function errorSnapshot(
  source: SearchSource,
  error: string,
): {
  source: SearchSource;
  status: 'error';
  error: string;
  sites: [];
} {
  return { source, status: 'error', error, sites: [] };
}
