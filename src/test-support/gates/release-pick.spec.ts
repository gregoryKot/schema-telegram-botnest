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

  // Инцидент 2026-12-03: выкатка вперёд с явным sha была принята за откат,
  // замок молча заморозил прод на 15 часов.
  describe('замок Release-Hold ставит только откат', () => {
    const input = {
      commits: [A, B, C],
      runs: [done(A, 'success')],
      deployed: B,
    };

    it('sha старее прода — откат: замок стоит', () => {
      expect(pick(input, [`--sha=${C}`])).toMatchObject({
        action: 'release',
        sha: C,
        hold: 'true',
      });
    });

    it('sha новее прода — выкатка вперёд: замка нет', () => {
      expect(pick(input, [`--sha=${A}`])).toMatchObject({
        action: 'release',
        sha: A,
        hold: 'false',
      });
    });

    it('прод вне окна коммитов или ветки ещё нет — это тоже вперёд, без замка', () => {
      for (const deployed of [D, null]) {
        expect(pick({ ...input, deployed }, [`--sha=${B}`]).hold).toBe('false');
      }
    });

    it('выкатка вперёд стоящий замок не снимает — снимает только запуск без sha', () => {
      const locked = { ...input, deployed: C, hold: true };
      expect(pick(locked, [`--sha=${B}`])).toMatchObject({
        action: 'release',
        sha: B,
        hold: 'true',
      });
      expect(pick(locked, ['--manual']).hold).toBeUndefined();
    });
  });

  describe('замок пропускает срез — сигнал held', () => {
    const locked = (holdSince: string, now: string) => ({
      commits: [A, B, C],
      dates: { [A]: '2026-12-03T10:00:00Z', [B]: '2026-12-02T10:00:00Z' },
      runs: [done(A, 'success')],
      deployed: C,
      hold: true,
      holdSince,
      now: Date.parse(now),
    });

    it('после постановки замка прошёл срез и есть что выкатить — held', () => {
      expect(
        pick(locked('2026-12-03T08:11:00Z', '2026-12-03T20:05:00Z')),
      ).toMatchObject({ action: 'none', held: 'true', mainRed: 'false' });
    });

    it('замок поставлен после последнего среза — откат свежий, тишина', () => {
      expect(
        pick(locked('2026-12-03T08:11:00Z', '2026-12-03T19:00:00Z')),
      ).toMatchObject({ action: 'none', held: 'false' });
    });

    it('срез прошёл, но выкатывать нечего — тишина', () => {
      const input = locked('2026-12-03T08:11:00Z', '2026-12-03T20:05:00Z');
      expect(pick({ ...input, deployed: A }).held).toBe('false');
      expect(pick({ ...input, runs: [done(A, 'failure')] }).held).toBe('false');
    });

    it('release.yml: held красит джобу при любом источнике, alarm напоминает с троттлингом', () => {
      const yml = readFileSync(
        join(__dirname, '../../../.github/workflows/release.yml'),
        'utf8',
      );
      expect(yml).toContain("if: steps.pick.outputs.held == 'true'\n");
      expect(yml).toContain('held: ${{ steps.pick.outputs.held }}');
      expect(yml).toMatch(
        /remind_hours: \$\{\{ needs\.release\.outputs\.held == 'true' && [1-9]\d* \|\| 0 \}\}/,
      );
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
    // Дата замка неизвестна — сигнал громкий, а не немой.
    expect(pick(input).held).toBe('true');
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

  it('час среза и события CI в release-pick.mjs и в пробе releaseLag совпадают', () => {
    const root = join(__dirname, '../../..');
    const mjs = readFileSync(join(root, 'scripts/release-pick.mjs'), 'utf8');
    const ts = readFileSync(
      join(root, 'src/infra/self-check/release-lag-assess.ts'),
      'utf8',
    );
    const hour = /RELEASE_CUT_HOUR_UTC = (\d+)/.exec(mjs)?.[1];
    expect(hour).toBeDefined();
    expect(/RELEASE_CUT_HOUR_UTC = (\d+)/.exec(ts)?.[1]).toBe(hour);
    const events = (src: string) =>
      /CI(?:_MAIN)?_EVENTS = (\[[^\]]*\])/.exec(src)?.[1];
    expect(events(mjs)).toBeDefined();
    expect(events(ts)).toBe(events(mjs));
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

  it('release-pick-live: даты коммитов и дата замка берутся из commit.committer.date', () => {
    const live = join(__dirname, '../../../scripts/release-pick-live.mjs');
    const code = `
      const sha = 'a'.repeat(40);
      globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () =>
        url.includes('/commits?') ? [{ sha, commit: { committer: { date: '2026-12-02T10:00:00Z' } } }]
        : url.includes('/runs') ? { workflow_runs: [] }
        : { commit: { message: 'x\\n\\nRelease-Hold: true', committer: { date: '2026-12-03T08:11:00Z' } } } });
      const { loadLive } = await import(${JSON.stringify(live)});
      const { dates, hold, holdSince } = await loadLive();
      console.log(JSON.stringify({ dates, hold, holdSince }));`;
    const res = spawnSync('node', ['--input-type=module', '-e', code], {
      encoding: 'utf8',
    });
    expect(JSON.parse(res.stdout)).toEqual({
      dates: { ['a'.repeat(40)]: '2026-12-02T10:00:00Z' },
      hold: true,
      holdSince: '2026-12-03T08:11:00Z',
    });
  });
  // Мерж поездом (GITHUB_TOKEN) push не порождает — его CI на main идёт workflow_dispatch.
  it('release-pick-live: прогон workflow_dispatch на main выкатывается, прочие события — нет', () => {
    const live = join(__dirname, '../../../scripts/release-pick-live.mjs');
    const pickMjs = join(__dirname, '../../../scripts/release-pick.mjs');
    const code = `
      const [a, b] = ['a'.repeat(40), 'b'.repeat(40)];
      const run = (sha, event) => ({ head_sha: sha, event, status: 'completed', conclusion: 'success' });
      globalThis.fetch = async (url) => ({ ok: true, status: 200, json: async () =>
        url.includes('/commits?') ? [b, a].map((sha) => ({ sha, commit: { committer: { date: '2026-12-02T10:00:00Z' } } }))
        : url.includes('/runs') ? { workflow_runs: [run(b, 'schedule'), run(a, 'workflow_dispatch')] }
        : { commit: { message: 'x' } } });
      const { loadLive } = await import(${JSON.stringify(live)});
      const { pickRelease } = await import(${JSON.stringify(pickMjs)});
      const data = await loadLive();
      console.log(JSON.stringify({ runs: data.runs.length, decision: pickRelease({ ...data, manual: true }) }));`;
    const res = spawnSync('node', ['--input-type=module', '-e', code], {
      encoding: 'utf8',
    });
    const out = JSON.parse(res.stdout);
    expect(out.runs).toBe(1);
    expect(out.decision).toMatchObject({
      action: 'release',
      sha: A,
      skipped: 1,
    });
  });
});
