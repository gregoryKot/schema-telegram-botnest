import { Probe } from './types';
import { GITHUB_REPO } from './ci-runs-github';
import {
  CI_MAIN_EVENTS,
  GreenRun,
  MainCommit,
  assessReleaseLag,
} from './release-lag-assess';

/**
 * Суточная выкатка (release.yml) отдана расписанию и событиям GitHub, а они
 * приходят с опозданием на часы или не приходят. Свой cron приложения надёжнее:
 * проба раз в час сверяет, что зелёный main до среза доехал до ветки production.
 * Решение и час среза — release-lag-assess.ts (сверка с release-pick.mjs — gates/release-pick.spec.ts).
 * 4 запроса в час при лимите 60/ч на IP.
 * reportInHealth: false — как у ciRuns: сигнал о GitHub не должен красить смок прода.
 */
const TIMEOUT_MS = 8_000;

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
  workflow_runs?: {
    head_sha: string;
    event?: string;
    conclusion?: string | null;
    head_commit?: { timestamp?: string };
  }[];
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

export function parseMainCommits(
  list: (CommitBody & { sha: string })[],
): MainCommit[] {
  return list.flatMap((c) =>
    c.commit?.committer?.date
      ? [{ sha: c.sha, committedAt: c.commit.committer.date }]
      : [],
  );
}

/** Прогоны CI на main, которые видит выкатка: sha с прогоном и зелёные. */
export function parseMainRuns(body: RunsBody): {
  ranShas: string[];
  greenRuns: GreenRun[];
} {
  const runs = (body.workflow_runs ?? []).filter((r) =>
    CI_MAIN_EVENTS.includes(r.event ?? ''),
  );
  const greenRuns = runs.flatMap((r) =>
    r.conclusion === 'success' && r.head_commit?.timestamp
      ? [{ sha: r.head_sha, committedAt: r.head_commit.timestamp }]
      : [],
  );
  return { ranShas: runs.map((r) => r.head_sha), greenRuns };
}

export function releaseLagProbe(): Probe {
  return {
    id: 'releaseLag',
    title: 'Выкатка на прод по срезу 20:00 UTC',
    reportInHealth: false,
    async run() {
      try {
        const prod = parseProduction(
          await getJson<CommitBody>('/commits/production'),
        );
        const base = { now: Date.now(), ...prod, deployedCommittedAt: null };
        if (prod.hold) return assessReleaseLag({ ...base, greenRuns: [] });
        const [runs, list] = await Promise.all([
          getJson<RunsBody>(
            '/actions/workflows/ci.yml/runs?branch=main&per_page=50',
          ),
          getJson<(CommitBody & { sha: string })[]>(
            '/commits?sha=main&per_page=30',
          ),
        ]);
        const { ranShas, greenRuns } = parseMainRuns(runs);
        const commits = parseMainCommits(list);
        const at = (sha: string | null) =>
          commits.find((c) => c.sha === sha)?.committedAt ?? null;
        let deployedCommittedAt = at(prod.deployedSha);
        if (!deployedCommittedAt && prod.deployedSha) {
          const c = await getJson<CommitBody>(`/commits/${prod.deployedSha}`);
          deployedCommittedAt = c.commit?.committer?.date ?? null;
        }
        return assessReleaseLag({
          ...base,
          ...{ greenRuns, deployedCommittedAt, commits, ranShas },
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
