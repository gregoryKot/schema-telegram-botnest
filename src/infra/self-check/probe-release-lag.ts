import { Probe, ProbeResult } from './types';
import { GITHUB_REPO } from './ci-runs-github';

/**
 * Суточная выкатка (release.yml) отдана расписанию и событиям GitHub, а они
 * приходят с опозданием на часы или не приходят. Свой cron приложения надёжнее:
 * проба раз в час сверяет, что зелёный main до среза доехал до ветки production.
 * Час среза — тот же, что RELEASE_CUT_HOUR_UTC в scripts/release-pick.mjs
 * (сверка — gates/release-pick.spec.ts). 3 запроса в час при лимите 60/ч на IP.
 * reportInHealth: false — как у ciRuns: сигнал о GitHub не должен красить смок прода.
 */
export const RELEASE_CUT_HOUR_UTC = 20;
export const RELEASE_LAG_GRACE_HOURS = 12;
const HOUR_MS = 3_600_000;
const TIMEOUT_MS = 8_000;

export interface GreenRun {
  sha: string;
  committedAt: string;
}

export interface ReleaseLagInput {
  now: number;
  deployedSha: string | null;
  hold: boolean;
  greenRuns: GreenRun[];
  deployedCommittedAt: string | null;
}

function lastCut(now: number): number {
  const d = new Date(now);
  const cut = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    RELEASE_CUT_HOUR_UTC,
  );
  return cut > now ? cut - 24 * HOUR_MS : cut;
}

function when(ms: number): string {
  const day = new Date(ms).toLocaleString('ru-RU', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${day} UTC`;
}

export function assessReleaseLag(i: ReleaseLagInput): ProbeResult {
  if (i.hold)
    return { ok: true, detail: 'прод держит откат — выкатку по срезу не ждём' };
  const cut = lastCut(i.now);
  const lateH = Math.floor((i.now - cut) / HOUR_MS);
  if (lateH < RELEASE_LAG_GRACE_HOURS)
    return { ok: true, detail: 'срез свежий, грейс не вышел' };
  const deployedAt = Date.parse(i.deployedCommittedAt ?? '');
  if (!i.deployedSha || Number.isNaN(deployedAt)) {
    return {
      ok: true,
      detail: 'на проде нет метки коммита main — сравнивать нечего',
    };
  }
  const due = i.greenRuns
    .map((r) => ({ sha: r.sha, at: Date.parse(r.committedAt) }))
    .filter((r) => r.sha !== i.deployedSha && r.at <= cut && r.at > deployedAt)
    .sort((a, b) => b.at - a.at)[0];
  if (!due) return { ok: true, detail: 'прод на последнем зелёном до среза' };
  return {
    ok: false,
    detail:
      `Выкатка не доехала: зелёный main от ${when(due.at)} не на проде уже ${lateH} ч ` +
      `после среза 20:00 UTC. Нужен ручной запуск «Выкатка на прод»`,
  };
}

async function getJson<T>(path: string): Promise<T> {
  const res = await fetch(
    `https://api.github.com/repos/${GITHUB_REPO}${path}`,
    {
      headers: {
        Accept: 'application/vnd.github+json',
        'User-Agent': 'schemehappens-self-check',
      },
      signal: AbortSignal.timeout(TIMEOUT_MS),
    },
  );
  if (!res.ok) throw new Error(`GitHub API ответил HTTP ${res.status}`);
  return (await res.json()) as T;
}

interface CommitBody {
  commit?: { message?: string; committer?: { date?: string } };
}
interface RunsBody {
  workflow_runs?: { head_sha: string; head_commit?: { timestamp?: string } }[];
}

export function parseProduction(body: CommitBody): {
  deployedSha: string | null;
  hold: boolean;
} {
  const msg = body.commit?.message ?? '';
  return {
    deployedSha: /^Main-Commit: ([0-9a-f]{40})$/m.exec(msg)?.[1] ?? null,
    hold: /^Release-Hold: true$/m.test(msg),
  };
}

export function parseGreenRuns(body: RunsBody): GreenRun[] {
  return (body.workflow_runs ?? []).flatMap((r) =>
    r.head_commit?.timestamp
      ? [{ sha: r.head_sha, committedAt: r.head_commit.timestamp }]
      : [],
  );
}

export function releaseLagProbe(): Probe {
  return {
    id: 'releaseLag',
    title: 'Выкатка на прод по срезу 20:00 UTC',
    reportInHealth: false,
    retryOnce: true, // живой запрос к стороннему хосту (Probe.retryOnce)
    async run() {
      try {
        const prod = parseProduction(
          await getJson<CommitBody>('/commits/production'),
        );
        if (prod.hold)
          return assessReleaseLag({
            now: Date.now(),
            ...prod,
            greenRuns: [],
            deployedCommittedAt: null,
          });
        const greenRuns = parseGreenRuns(
          await getJson<RunsBody>(
            '/actions/workflows/ci.yml/runs?branch=main&event=push&status=success&per_page=50',
          ),
        );
        let deployedCommittedAt =
          greenRuns.find((r) => r.sha === prod.deployedSha)?.committedAt ??
          null;
        if (!deployedCommittedAt && prod.deployedSha) {
          const c = await getJson<CommitBody>(`/commits/${prod.deployedSha}`);
          deployedCommittedAt = c.commit?.committer?.date ?? null;
        }
        return assessReleaseLag({
          now: Date.now(),
          ...prod,
          greenRuns,
          deployedCommittedAt,
        });
      } catch (e) {
        const msg = (e as Error)?.message?.slice(0, 150) ?? 'сеть недоступна';
        return {
          ok: false,
          detail: `не удалось узнать состояние выкатки: ${msg}`,
        };
      }
    },
  };
}
