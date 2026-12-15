import { ProbeResult } from './types';

// Решение пробы releaseLag (probe-release-lag.ts): срез, грейс, голова среза без CI.
// Мерж от GITHUB_TOKEN push не порождает: у такого коммита нет прогона CI, и
// выкатка (scripts/release-pick.mjs) его не видит — зелёного для пробы тоже нет.
export const RELEASE_CUT_HOUR_UTC = 20;

/** Прогоны ci.yml на main, которые видит выкатка (CI_EVENTS в release-pick.mjs). */
export const CI_MAIN_EVENTS = ['push', 'workflow_dispatch'];

export interface MainCommit {
  sha: string;
  committedAt: string;
}

export function lastCut(now: number): number {
  const d = new Date(now);
  const cut = Date.UTC(
    d.getUTCFullYear(),
    d.getUTCMonth(),
    d.getUTCDate(),
    RELEASE_CUT_HOUR_UTC,
  );
  return cut > now ? cut - 24 * HOUR_MS : cut;
}

export function when(ms: number): string {
  const day = new Date(ms).toLocaleString('ru-RU', {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    hour: '2-digit',
    minute: '2-digit',
  });
  return `${day} UTC`;
}

/**
 * Самый новый коммит main не позже среза и новее выкаченного, если у него нет
 * прогона CI ни одного из CI_MAIN_EVENTS (`ranShas`) — иначе null.
 */
export function unrunTip(
  commits: MainCommit[],
  ranShas: string[],
  cut: number,
  deployedAt: number,
): { sha: string; at: number } | null {
  const tip = commits
    .map((c) => ({ sha: c.sha, at: Date.parse(c.committedAt) }))
    .filter((c) => c.at <= cut && c.at > deployedAt)
    .sort((a, b) => b.at - a.at)[0];
  return tip && !ranShas.includes(tip.sha) ? tip : null;
}

export const RELEASE_LAG_GRACE_HOURS = 12;
const HOUR_MS = 3_600_000;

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
  /** Коммиты main и sha с прогоном CI (push/dispatch): голова среза без CI — тревога. */
  commits?: MainCommit[];
  ranShas?: string[];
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
  const unrun = unrunTip(i.commits ?? [], i.ranShas ?? [], cut, deployedAt);
  if (unrun)
    return {
      ok: false,
      detail:
        `Коммит main ${unrun.sha.slice(0, 7)} от ${when(unrun.at)} без прогона CI — выкатка его не видит. ` +
        `Нужен запуск CI на main (workflow_dispatch), затем «Выкатка на прод»`,
    };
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
