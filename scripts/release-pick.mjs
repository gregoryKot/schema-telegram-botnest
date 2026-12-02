#!/usr/bin/env node
// Выбор коммита main для суточной выкатки на прод (.github/workflows/release.yml).
// Прод собирается из ветки production; сюда приходит вопрос «до какого коммита
// main её довести». Не гейт: печатает решение строками `ключ=значение`.
//
//   node scripts/release-pick.mjs                 # живой GitHub API (GITHUB_TOKEN, GITHUB_REPOSITORY)
//   node scripts/release-pick.mjs --input=f.json  # образец: {commits, dates, runs, deployed, now}
//   … --sha=<коммит main>                         # срочная выкатка или откат на этот коммит
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { resolve } from 'node:path';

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
  const m = new RegExp(`^${MAIN_TRAILER}: ([0-9a-f]{40})$`, 'm').exec(
    message ?? '',
  );
  return m ? m[1] : null;
}

/**
 * commits — sha коммитов main, новые первыми; runs — прогоны CI на push в main,
 * новые первыми ({sha, status, conclusion}); deployed — sha main на проде или null.
 * Берётся самый новый зелёный коммит новее выкаченного. `mainRed` — последний
 * ЗАВЕРШЁННЫЙ прогон красный: идущий прогон свежего мержа сигналом не считается.
 * Коммит без прогона в окне (100 последних) считается идущим и не выкатывается.
 * dates — {sha: ISO}, now — ms/ISO: не ручной запуск берёт коммиты с датой ≤ среза
 * (без даты — проходит срез).
 */
export function pickRelease({ commits, dates = {}, now, runs, deployed, forced, hold, manual }) {
  // Откат (--sha) ставит замок: расписание не вернёт на прод то, с чего ушли.
  // Снимает замок ручной запуск без sha — после починки main.
  if (!forced && hold && !manual) {
    return { action: 'none', reason: 'прод держит откат — снимет ручной запуск без sha', mainRed: false };
  }
  if (forced) {
    if (!commits.includes(forced)) {
      return { action: 'error', reason: `коммита ${forced} нет среди последних ${commits.length} коммитов main` };
    }
    return forced === deployed
      ? { action: 'none', reason: 'этот коммит уже на проде', mainRed: false }
      : { action: 'release', sha: forced, hold: true, mainRed: false };
  }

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
