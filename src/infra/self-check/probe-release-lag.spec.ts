// Проба «срез не доехал»: решение — чистая assessReleaseLag, разбор ответов — на
// записанных ответах GitHub (test/fixtures/recorded/github-production-commit.json,
// github-ci-push-runs.json, github-ci-dispatch-runs.json, github-main-commits.json).
import {
  parseMainCommits,
  parseMainRuns,
  parseProduction,
  releaseLagProbe,
} from './probe-release-lag';
import { assessReleaseLag, ReleaseLagInput } from './release-lag-assess';
import { loadRecordedFixture } from '../../test-support/recorded-fixture';

const MAIN = 'a'.repeat(40);
const NEW = 'b'.repeat(40);
const input = (over: Partial<ReleaseLagInput>): ReleaseLagInput => ({
  now: Date.parse('2026-12-02T09:00:00Z'), // срез 01.12 20:00 + 13 ч
  deployedSha: MAIN,
  hold: false,
  greenRuns: [{ sha: NEW, committedAt: '2026-12-01T18:00:00Z' }],
  deployedCommittedAt: '2026-12-01T10:00:00Z',
  ...over,
});

describe('assessReleaseLag', () => {
  it('зелёный до среза не доехал, грейс вышел — тревога с датой и часами', () => {
    const r = assessReleaseLag(input({}));
    expect(r.ok).toBe(false);
    expect(r.detail).toMatch(/Выкатка не доехала.*1 декабря.*13 ч/);
  });

  it('доехал (на проде он сам) — ok', () => {
    expect(
      assessReleaseLag(
        input({
          deployedSha: NEW,
          deployedCommittedAt: '2026-12-01T18:00:00Z',
        }),
      ).ok,
    ).toBe(true);
  });

  it('в пределах грейса — ok', () => {
    expect(
      assessReleaseLag(input({ now: Date.parse('2026-12-02T07:59:00Z') })).ok,
    ).toBe(true);
  });

  it('замок отката — ok', () => {
    expect(assessReleaseLag(input({ hold: true })).ok).toBe(true);
  });

  it('коммиты только после среза — ok', () => {
    const greenRuns = [{ sha: NEW, committedAt: '2026-12-01T21:00:00Z' }];
    expect(assessReleaseLag(input({ greenRuns })).ok).toBe(true);
  });

  it('на проде коммит новее среза (ручная выкатка) — ok', () => {
    expect(
      assessReleaseLag(input({ deployedCommittedAt: '2026-12-01T23:00:00Z' }))
        .ok,
    ).toBe(true);
  });
});

// Мерж поездом (GITHUB_TOKEN) push не порождает: голова среза без прогона CI не выкатится.
describe('голова среза без прогона CI', () => {
  const commits = [
    { sha: NEW, committedAt: '2026-12-01T18:00:00Z' },
    { sha: MAIN, committedAt: '2026-12-01T10:00:00Z' },
  ];
  it('нет прогона ни push, ни dispatch — тревога с sha и подсказкой', () => {
    const r = assessReleaseLag(input({ greenRuns: [], commits, ranShas: [] }));
    expect(r.ok).toBe(false);
    expect(r.detail).toMatch(/bbbbbbb.*без прогона CI.*workflow_dispatch/);
  });

  it('прогон есть, голова на проде или после среза — тишина', () => {
    expect(
      assessReleaseLag(input({ commits, ranShas: [NEW], greenRuns: [] })).ok,
    ).toBe(true);
    const late = [{ sha: NEW, committedAt: '2026-12-01T21:00:00Z' }];
    expect(
      assessReleaseLag(input({ greenRuns: [], commits: late, ranShas: [] })).ok,
    ).toBe(true);
  });
});

describe('разбор ответов GitHub (записанные фикстуры)', () => {
  it('production: sha main из трейлера, замка нет', () => {
    const body = JSON.parse(
      loadRecordedFixture('github-production-commit.json'),
    );
    expect(parseProduction(body)).toEqual({
      deployedSha: '3464c38f4acfedf54e2a010aa76b30a55e61e967',
      hold: false,
    });
    expect(
      parseProduction({
        commit: { message: `x\n\nMain-Commit: ${MAIN}\nRelease-Hold: true` },
      }),
    ).toEqual({
      deployedSha: MAIN,
      hold: true,
    });
  });

  it('прогоны CI main: push и workflow_dispatch считаются, прочие события — нет', () => {
    const dispatch = parseMainRuns(
      JSON.parse(loadRecordedFixture('github-ci-dispatch-runs.json')),
    );
    expect(dispatch.ranShas).toHaveLength(2);
    expect(dispatch.greenRuns[0].sha).toBe(
      '7e9c28f31799584a015f60b4fa0ae16e071f40cd',
    );
    expect(
      parseMainRuns({ workflow_runs: [{ head_sha: NEW, event: 'schedule' }] })
        .ranShas,
    ).toEqual([]);
    expect(
      parseMainCommits(
        JSON.parse(loadRecordedFixture('github-main-commits.json')),
      )[0],
    ).toEqual({
      sha: '2d1636c0edef42446f5faea5ddf60b4a5ab43bae',
      committedAt: '2026-12-14T07:15:32Z',
    });
    const { greenRuns: runs } = parseMainRuns(
      JSON.parse(loadRecordedFixture('github-ci-push-runs.json')),
    );
    expect(runs).toHaveLength(4);
    expect(runs[0]).toEqual({
      sha: '318490e481125ac620c26892f22a429d99e7e087',
      committedAt: '2026-12-02T10:52:57Z',
    });
  });
});

describe('releaseLagProbe', () => {
  const originalFetch = global.fetch;
  afterEach(() => {
    global.fetch = originalFetch;
    jest.restoreAllMocks();
  });

  it('сеть упала — не бросает, ok:false (как ciRuns)', async () => {
    global.fetch = jest.fn().mockRejectedValue(new Error('ECONNRESET'));
    const r = await releaseLagProbe().run();
    expect(r.ok).toBe(false);
    expect(r.detail).toMatch(/не удалось узнать/);
  });

  it('выкаченного коммита нет в списке коммитов — берёт дату отдельным запросом', async () => {
    jest.spyOn(Date, 'now').mockReturnValue(Date.parse('2026-12-03T09:00:00Z'));
    const json = (body: unknown) => ({
      ok: true,
      status: 200,
      json: async () => body,
    });
    const fetchMock = jest.fn(async (url: string) => {
      if (url.includes('/commits/production'))
        return json(
          JSON.parse(loadRecordedFixture('github-production-commit.json')),
        );
      if (url.includes('/actions/'))
        return json(
          JSON.parse(loadRecordedFixture('github-ci-push-runs.json')),
        );
      if (url.includes('/commits?')) return json([]);
      return json({ commit: { committer: { date: '2026-12-01T05:00:00Z' } } });
    });
    global.fetch = fetchMock;
    const r = await releaseLagProbe().run();
    expect(fetchMock).toHaveBeenCalledTimes(4);
    expect(r.ok).toBe(false); // зелёный до среза 02.12 новее выкаченного от 01.12
  });
});
