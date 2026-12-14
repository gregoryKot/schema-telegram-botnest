#!/usr/bin/env node
// Страховка выкатки: мерж от GITHUB_TOKEN (поезд, auto-merge, включённый очередью)
// push не порождает, и у головы main нет прогона CI — release-pick её не выкатит.
// Шаг очереди (.github/workflows/merge-queue.yml) запускает ci.yml на main через
// workflow_dispatch: такие события GITHUB_TOKEN прогоны создают. Тест — gates/main-ci-kick.spec.ts.
//   GITHUB_TOKEN=… GITHUB_REPOSITORY=owner/repo node scripts/main-ci-kick.mjs
import { resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { CI_EVENTS } from './release-pick.mjs';

/** Свежий push-прогон GitHub создаёт не мгновенно: моложе этого голову не трогаем. */
export const KICK_AFTER_MS = 2 * 60_000;

/** head — {sha, date}; runs — прогоны ci.yml этого sha ({event}). Решение: 'kick' | причина молчать. */
export function kickDecision({ head, runs, now }) {
  if (runs.some((r) => CI_EVENTS.includes(r.event))) return 'есть прогон CI';
  if (now - Date.parse(head.date) < KICK_AFTER_MS) return 'голова свежая — ждём push-прогон';
  return 'kick';
}

async function main() {
  const api = `https://api.github.com/repos/${process.env.GITHUB_REPOSITORY}`;
  const call = async (method, path, body) => {
    const res = await fetch(api + path, {
      method,
      headers: { authorization: `Bearer ${process.env.GITHUB_TOKEN}`, accept: 'application/vnd.github+json' },
      body: body && JSON.stringify(body),
      signal: AbortSignal.timeout(30_000),
    });
    if (!res.ok) throw new Error(`${method} ${path}: HTTP ${res.status}`);
    return res.status === 204 ? null : res.json();
  };
  const tip = await call('GET', '/commits/main');
  const head = { sha: tip.sha, date: tip.commit.committer.date };
  const runs = (await call('GET', `/actions/workflows/ci.yml/runs?branch=main&head_sha=${head.sha}&per_page=20`)).workflow_runs;
  const decision = kickDecision({ head, runs, now: Date.now() });
  if (decision !== 'kick') return console.log(`main ${head.sha.slice(0, 7)}: ${decision}`);
  await call('POST', '/actions/workflows/ci.yml/dispatches', { ref: 'main' });
  console.log(`main ${head.sha.slice(0, 7)}: прогона CI нет — запущен workflow_dispatch`);
}

if (resolve(process.argv[1] ?? '') === fileURLToPath(import.meta.url)) {
  main().catch((e) => {
    console.error(`::warning::main-ci-kick: ${e.message}`);
    process.exit(1);
  });
}
