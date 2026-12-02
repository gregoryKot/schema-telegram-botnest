// Выбор коммита для суточной выкатки (scripts/release-pick.mjs): на прод уходит
// только зелёный коммит main, красный main поднимает сигнал, повтор — без пуша.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { runGate } from './gate-sandbox';

const sha = (c: string) => c.repeat(40);
const [A, B, C, D] = ['a', 'b', 'c', 'd'].map(sha);
const done = (s: string, conclusion: string) => ({
  sha: s,
  status: 'completed',
  conclusion,
});

function pick(input: object, args: string[] = []) {
  const res = runGate(
    'release-pick.mjs',
    { 'input.json': JSON.stringify(input) },
    { args: ['--input=input.json', ...args] },
  );
  const out = Object.fromEntries(
    res.stdout
      .trim()
      .split('\n')
      .map((l) => l.split(/=(.*)/s).slice(0, 2)),
  );
  return { status: res.status, ...out };
}

describe('release-pick.mjs', () => {
  it('зелёная голова main — уходит она', () => {
    const r = pick({
      commits: [A, B, C],
      runs: [done(A, 'success'), done(B, 'success')],
      deployed: C,
    });
    expect(r).toMatchObject({ action: 'release', sha: A, mainRed: 'false' });
  });

  it('голова ещё в CI — уходит последний зелёный, сигнала нет', () => {
    const r = pick({
      commits: [A, B, C],
      runs: [
        { sha: A, status: 'in_progress', conclusion: null },
        done(B, 'success'),
      ],
      deployed: C,
    });
    expect(r).toMatchObject({ action: 'release', sha: B, mainRed: 'false' });
  });

  it('красная голова — уходит зелёный под ней, сигнал поднят', () => {
    const r = pick({
      commits: [A, B, C],
      runs: [done(A, 'failure'), done(B, 'success')],
      deployed: C,
    });
    expect(r).toMatchObject({ action: 'release', sha: B, mainRed: 'true' });
  });

  it('зелёного новее прода нет — день пропущен с сигналом, старый зелёный не берётся', () => {
    const r = pick({
      commits: [A, B, C, D],
      runs: [
        done(A, 'failure'),
        done(B, 'cancelled'),
        done(C, 'success'),
        done(D, 'success'),
      ],
      deployed: C,
    });
    expect(r).toMatchObject({ action: 'none', mainRed: 'true' });
  });

  it('на проде уже голова main — без пуша и без сигнала', () => {
    const r = pick({
      commits: [A, B],
      runs: [done(A, 'success')],
      deployed: A,
    });
    expect(r).toMatchObject({ action: 'none', mainRed: 'false' });
  });

  it('ветки production ещё нет — уходит последний зелёный', () => {
    const r = pick({
      commits: [A, B],
      runs: [done(A, 'success')],
      deployed: null,
    });
    expect(r).toMatchObject({ action: 'release', sha: A });
  });

  it('перезапуск прогона: решает самый новый прогон коммита', () => {
    const r = pick({
      commits: [A, B],
      runs: [done(A, 'success'), done(A, 'failure')],
      deployed: B,
    });
    expect(r).toMatchObject({ action: 'release', sha: A, mainRed: 'false' });
  });

  it('--sha: откат на коммит main без оглядки на CI; чужой коммит — exit 1', () => {
    const input = {
      commits: [A, B, C],
      runs: [done(B, 'failure')],
      deployed: A,
    };
    expect(pick(input, [`--sha=${B}`])).toMatchObject({
      action: 'release',
      sha: B,
    });
    expect(pick(input, [`--sha=${B}`]).hold).toBe('true');
    expect(pick(input, [`--sha=${D}`])).toMatchObject({
      status: 1,
      action: 'error',
    });
  });

  it('после отката расписание молчит, ручной запуск без sha снимает замок', () => {
    const input = {
      commits: [A, B, C],
      runs: [done(A, 'success')],
      deployed: C,
      hold: true,
    };
    expect(pick(input)).toMatchObject({ action: 'none', mainRed: 'false' });
    expect(pick(input, ['--manual'])).toMatchObject({
      action: 'release',
      sha: A,
    });
  });

  describe('срез 20:00 UTC', () => {
    const at = (iso: string) => Date.parse(iso);
    const base = (dates: Record<string, string>, now: string) => ({
      commits: [A, B, C],
      dates,
      runs: [done(A, 'success'), done(B, 'success')],
      deployed: C,
      now: at(now),
    });

    it('коммит до среза уходит, коммит после среза ждёт', () => {
      const input = base(
        { [A]: '2026-12-02T20:30:00Z', [B]: '2026-12-02T19:00:00Z' },
        '2026-12-02T21:00:00Z',
      );
      expect(pick(input)).toMatchObject({ action: 'release', sha: B });
    });

    it('запуск в 19:59 берёт срез вчерашних 20:00', () => {
      const dates = {
        [A]: '2026-12-02T10:00:00Z',
        [B]: '2026-12-01T19:00:00Z',
      };
      expect(pick(base(dates, '2026-12-02T19:59:00Z'))).toMatchObject({
        action: 'release',
        sha: B,
      });
      expect(pick(base(dates, '2026-12-02T20:01:00Z'))).toMatchObject({
        action: 'release',
        sha: A,
      });
    });

    it('все новые после среза — none без сигнала; ручной запуск срез игнорирует', () => {
      const input = base(
        { [A]: '2026-12-02T20:30:00Z', [B]: '2026-12-02T20:10:00Z' },
        '2026-12-02T21:00:00Z',
      );
      expect(pick(input)).toMatchObject({ action: 'none', mainRed: 'false' });
      expect(pick(input, ['--manual'])).toMatchObject({
        action: 'release',
        sha: A,
      });
    });

    it('зелёный до среза + красный после — выкатка зелёного, сигнала нет', () => {
      const input = {
        ...base(
          { [A]: '2026-12-02T20:30:00Z', [B]: '2026-12-02T19:00:00Z' },
          '2026-12-02T21:00:00Z',
        ),
        runs: [done(A, 'failure'), done(B, 'success')],
      };
      expect(pick(input)).toMatchObject({
        action: 'release',
        sha: B,
        mainRed: 'false',
      });
    });
  });

  it('час среза в release-pick.mjs и в пробе releaseLag совпадает', () => {
    const root = join(__dirname, '../../..');
    const mjs = readFileSync(join(root, 'scripts/release-pick.mjs'), 'utf8');
    const ts = readFileSync(
      join(root, 'src/infra/self-check/probe-release-lag.ts'),
      'utf8',
    );
    const hour = /RELEASE_CUT_HOUR_UTC = (\d+)/.exec(mjs)?.[1];
    expect(hour).toBeDefined();
    expect(/RELEASE_CUT_HOUR_UTC = (\d+)/.exec(ts)?.[1]).toBe(hour);
  });

  it('release.yml запускается от завершения CI (расписание GitHub ненадёжно)', () => {
    const yml = readFileSync(
      join(__dirname, '../../../.github/workflows/release.yml'),
      'utf8',
    );
    const ci = readFileSync(
      join(__dirname, '../../../.github/workflows/ci.yml'),
      'utf8',
    );
    const ciName = /^name: (.+)$/m.exec(ci)![1].trim();
    expect(yml).toMatch(
      /workflow_run:\s+workflows: \[CI\]\s+types: \[completed\]/,
    );
    expect(ciName).toBe('CI');
  });

  it('запуск от CI о красном main молчит — сигналит расписание и ручной (№14)', () => {
    const yml = readFileSync(
      join(__dirname, '../../../.github/workflows/release.yml'),
      'utf8',
    );
    expect(yml).toContain(
      "if: steps.pick.outputs.mainRed == 'true' && github.event_name != 'workflow_run'",
    );
    expect(yml).toMatch(
      /if: always\(\) && !\(github\.event_name == 'workflow_run' && [^\n]*mainRed == 'true'\)/,
    );
  });

  it('release-pick-live: даты коммитов берутся из commit.committer.date', () => {
    const live = join(__dirname, '../../../scripts/release-pick-live.mjs');
    const code = `
      const sha = 'a'.repeat(40);
      globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () =>
        url.includes('/commits?') ? [{ sha, commit: { committer: { date: '2026-12-02T10:00:00Z' } } }]
        : url.includes('/runs') ? { workflow_runs: [] } : { commit: { message: 'x' } } });
      const { loadLive } = await import(${JSON.stringify(live)});
      console.log(JSON.stringify((await loadLive()).dates));`;
    const res = spawnSync('node', ['--input-type=module', '-e', code], {
      encoding: 'utf8',
    });
    expect(JSON.parse(res.stdout)).toEqual({
      ['a'.repeat(40)]: '2026-12-02T10:00:00Z',
    });
  });
});
