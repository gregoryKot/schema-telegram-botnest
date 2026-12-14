#!/usr/bin/env node
// Выбор коммита main для суточной выкатки на прод (.github/workflows/release.yml).
// Прод — ветка production; вопрос — до какого коммита main её довести. Печатает `ключ=значение`.
//
//   node scripts/release-pick.mjs                 # живой GitHub API (GITHUB_TOKEN, GITHUB_REPOSITORY)
//   node scripts/release-pick.mjs --input=f.json  # образец: {commits, dates, runs, deployed, now}
//   … --sha=<коммит main>                         # старее прода — откат с замком, новее — выкатка вперёд
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

/** Час среза, UTC: уходит последний зелёный коммит main не новее последней прошедшей границы.
 * Тот же час — в src/infra/self-check/probe-release-lag.ts (сверка — release-pick.spec.ts). */
export const RELEASE_CUT_HOUR_UTC = 20;

/** ms последней прошедшей границы среза (не позже `now`). */
export function lastCutoff(now, hourUtc = RELEASE_CUT_HOUR_UTC) {
  const d = new Date(now);
  const cut = Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate(), hourUtc);
  return cut > d.getTime() ? cut - 86_400_000 : cut;
}

/** Трейлер коммита ветки production: какой коммит main в нём лежит. */
export const MAIN_TRAILER = 'Main-Commit';

export function deployedFromMessage(message) {
  const m = new RegExp(`^${MAIN_TRAILER}: ([0-9a-f]{40})$`, 'm').exec(message ?? '');
  return m ? m[1] : null;
}

// Мерж от GITHUB_TOKEN push не порождает — его CI на main идёт workflow_dispatch (merge-train.mjs, main-ci-kick.mjs).
export const CI_EVENTS = ['push', 'workflow_dispatch'];
/**
 * commits — sha коммитов main, новые первыми; runs — прогоны CI main (CI_EVENTS),
 * новые первыми ({sha, status, conclusion}); deployed — sha main на проде или null.
 * Берётся самый новый зелёный коммит новее выкаченного. `mainRed` — последний
 * ЗАВЕРШЁННЫЙ прогон красный: идущий прогон свежего мержа сигналом не считается.
 * Коммит без прогона в окне (100 последних) считается идущим и не выкатывается.
 * dates — {sha: ISO}, now — ms/ISO: не ручной запуск берёт коммиты с датой ≤ среза
 * (без даты — проходит срез). hold — на проде замок отката, holdSince — ISO его постановки.
 */
export function pickRelease(input) {
  const { commits, now, deployed, forced, hold, holdSince, manual } = input;
  if (forced) {
    if (!commits.includes(forced)) {
      return { action: 'error', reason: `коммита ${forced} нет среди последних ${commits.length} коммитов main` };
    }
    if (forced === deployed) return { action: 'none', reason: 'этот коммит уже на проде', mainRed: false };
    // Замок ставит только откат: sha старее прода (main линеен — позже в списке значит предок).
    // Выкатка вперёд по sha замка не ставит, а уже стоящий не снимает.
    const rollback = commits.includes(deployed) && commits.indexOf(forced) > commits.indexOf(deployed);
    return { action: 'release', sha: forced, hold: rollback || Boolean(hold), mainRed: false };
  }
  // Замок отката: расписание не вернёт на прод то, с чего ушли; снимает ручной запуск без sha.
  // held — замок пропустил срез (после его постановки прошла граница, и есть что выкатить): сигнал;
  // дата замка неизвестна — тоже сигнал.
  if (hold && !manual) {
    const cut = now === undefined ? Infinity : lastCutoff(new Date(now).getTime());
    const held = pickGreen(input).action === 'release' && !(Date.parse(holdSince) > cut);
    return { action: 'none', reason: 'прод держит откат — снимет ручной запуск без sha', mainRed: false, held };
  }
  return pickGreen(input);
}

function pickGreen({ commits, dates = {}, now, runs, deployed, manual }) {
  const verdict = new Map();
  for (const run of runs) {
    if (!verdict.has(run.sha)) {
      verdict.set(run.sha, run.status === 'completed' ? run.conclusion : 'pending');
    }
  }

  const cut = manual || now === undefined ? Infinity : lastCutoff(new Date(now).getTime());
  const newer = [];
  for (const sha of commits) {
    if (sha === deployed) break;
    newer.push(sha);
  }
  const fresh = newer.filter((sha) => !(Date.parse(dates[sha]) > cut));
  if (newer.length > 0 && fresh.length === 0) {
    return { action: 'none', reason: 'новые коммиты main ждут среза 20:00 UTC', mainRed: false };
  }
  const lastDone = fresh.find((sha) => (verdict.get(sha) ?? 'pending') !== 'pending');
  const mainRed = lastDone !== undefined && verdict.get(lastDone) !== 'success';

  if (fresh.length === 0) {
    return { action: 'none', reason: 'на проде уже последний коммит main', mainRed };
  }
  const green = fresh.find((sha) => verdict.get(sha) === 'success');
  if (!green) {
    return { action: 'none', reason: `среди ${fresh.length} новых коммитов main нет зелёного`, mainRed };
  }
  return { action: 'release', sha: green, skipped: fresh.indexOf(green), mainRed };
}

async function main() {
  const arg = (name) =>
    process.argv.find((a) => a.startsWith(`--${name}=`))?.slice(name.length + 3) || undefined;
  const input = arg('input');
  const data = input ? JSON.parse(readFileSync(input, 'utf8')) : await (await import('./release-pick-live.mjs')).loadLive();
  const decision = pickRelease({
    now: Date.now(),
    ...data,
    forced: arg('sha'),
    manual: process.argv.includes('--manual'),
  });
  for (const [key, value] of Object.entries(decision)) console.log(`${key}=${value}`);
  if (decision.action === 'error') process.exit(1);
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(e.message);
    process.exit(1);
  });
}
