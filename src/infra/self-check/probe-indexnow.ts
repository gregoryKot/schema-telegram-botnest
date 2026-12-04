// IndexNow (№21): поисковик принимает пинг, только если файл ключа отдаётся на
// хосте. Живой GET /<ключ>.txt на обоих сайтах + исход последней отправки.
import { INDEXNOW_HOSTS, indexNowKey } from '../../indexnow/indexnow.config';
import { indexNowLast, isRejected } from '../../indexnow/indexnow.client';
import type { IndexNowResult } from '../../indexnow/indexnow.client';
import { Probe, ProbeResult } from './types';

type Env = Record<string, string | undefined>;
type Get = (
  url: string,
) => Promise<{ status: number; text: () => Promise<string> }>;
export interface IndexNowProbeDeps {
  get: Get;
  last: () => { at: Date | null; results: IndexNowResult[] };
}

const defaultGet: Get = (url) =>
  fetch(url, { signal: AbortSignal.timeout(10_000), redirect: 'manual' });

/** Вердикт по последней отправке. Чистая функция. */
export function judgeLastSubmit(last: {
  at: Date | null;
  results: IndexNowResult[];
}): ProbeResult {
  if (!last.at) return { ok: true, detail: 'пингов с этого запуска не было' };
  const bad = last.results.filter((r) => isRejected(r.status));
  if (bad.length)
    return {
      ok: false,
      detail: `площадка не приняла ключ: ${bad.map((r) => `${new URL(r.endpoint).host} → ${r.host} HTTP ${r.status}`).join(', ')}`,
    };
  const codes = last.results
    .map((r) => `${new URL(r.endpoint).host} ${r.status ?? 'нет ответа'}`)
    .join(', ');
  return {
    ok: true,
    detail: `последний пинг ${last.at.toISOString().slice(0, 16)}: ${codes}`,
  };
}

export function indexNowProbe(
  env?: Env,
  deps: IndexNowProbeDeps = { get: defaultGet, last: () => indexNowLast },
): Probe {
  return {
    id: 'indexNow',
    title: 'IndexNow: файл ключа и пинг поисковиков',
    // SEO, не доступность: красный /health уронил бы смок прода из-за поисковика.
    reportInHealth: false,
    retryOnce: true,
    async run() {
      const key = indexNowKey(env);
      if (!key) return { ok: true, detail: 'не настроено (нет INDEXNOW_KEY)' };
      for (const host of INDEXNOW_HOSTS) {
        const url = `https://${host}/${key}.txt`;
        try {
          const r = await deps.get(url);
          const body = r.status === 200 ? (await r.text()).trim() : '';
          if (body !== key)
            return {
              ok: false,
              detail: `${url} отдаёт HTTP ${r.status} без ключа — поисковик не примет пинг`,
            };
        } catch (e) {
          return {
            ok: false,
            detail: `${url} не ответил: ${String((e as Error)?.message ?? e).slice(0, 200)}`,
          };
        }
      }
      const last = judgeLastSubmit(deps.last());
      return last.ok
        ? { ok: true, detail: `файл ключа на месте; ${last.detail}` }
        : last;
    },
  };
}
