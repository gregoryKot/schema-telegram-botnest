// Страховка выкатки (scripts/main-ci-kick.mjs): голова main без прогона CI —
// мерж от GITHUB_TOKEN — получает workflow_dispatch ci.yml; с прогоном — тишина.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const ROOT = join(__dirname, '../../..');
const KICK = join(ROOT, 'scripts/main-ci-kick.mjs');

/** Запускает main() скрипта с подменённым fetch: runs — прогоны головы, age — её возраст. */
function runKick(runs: { event: string }[], ageMs: number) {
  const code = `
    const calls = [];
    const date = new Date(Date.now() - ${ageMs}).toISOString();
    globalThis.fetch = async (url, init = {}) => {
      calls.push((init.method ?? 'GET') + ' ' + url.replace(/^.*\\/repos\\/[^/]+\\/[^/]+/, ''));
      const body = url.endsWith('/commits/main') ? { sha: 'a'.repeat(40), commit: { committer: { date } } }
        : url.includes('/runs') ? { workflow_runs: ${JSON.stringify(runs)} } : null;
      return { ok: true, status: body ? 200 : 204, json: async () => body };
    };
    process.argv[1] = ${JSON.stringify(KICK)};
    await import(${JSON.stringify(KICK)});
    setTimeout(() => console.log(JSON.stringify(calls)), 50);`;
  const res = spawnSync('node', ['--input-type=module', '-e', code], {
    encoding: 'utf8',
    env: { ...process.env, GITHUB_REPOSITORY: 'o/r', GITHUB_TOKEN: 't' },
  });
  const lines = res.stdout.trim().split('\n');
  return JSON.parse(lines[lines.length - 1]) as string[];
}

const DISPATCH = 'POST /actions/workflows/ci.yml/dispatches';

describe('main-ci-kick.mjs', () => {
  it('у головы main нет прогона CI — workflow_dispatch ci.yml на main', () => {
    expect(runKick([], 10 * 60_000)).toContain(DISPATCH);
  });

  it('у головы только прогон чужого события (schedule) — тоже запуск', () => {
    expect(runKick([{ event: 'schedule' }], 10 * 60_000)).toContain(DISPATCH);
  });

  it('есть push- или dispatch-прогон — тишина', () => {
    expect(runKick([{ event: 'push' }], 10 * 60_000)).not.toContain(DISPATCH);
    expect(
      runKick([{ event: 'workflow_dispatch' }], 10 * 60_000),
    ).not.toContain(DISPATCH);
  });

  it('голова моложе двух минут — ждём push-прогон, не дублируем', () => {
    expect(runKick([], 30_000)).not.toContain(DISPATCH);
  });

  it('merge-queue.yml зовёт страховку после очереди, и поезд запускает CI сам', () => {
    const wf = readFileSync(
      join(ROOT, '.github/workflows/merge-queue.yml'),
      'utf8',
    );
    expect(wf).toMatch(
      /if: \$\{\{ always\(\) && !inputs\.dry_run \}\}[\s\S]{0,120}run: node scripts\/main-ci-kick\.mjs/,
    );
    const train = readFileSync(join(ROOT, 'scripts/merge-train.mjs'), 'utf8');
    expect(train).toMatch(
      /\['ci\.yml', 'merge-queue\.yml'\]\) await call\('POST'/,
    );
  });
});
