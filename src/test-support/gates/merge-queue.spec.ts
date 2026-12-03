// scripts/merge-queue.mjs — очередь мержа (не гейт, но пишет в живой
// репозиторий): скрипт исполняется по-настоящему против локального сервера,
// изображающего GitHub API. Обязательные проверки — из записанного ответа
// /rules/branches/main. Плюс форма .github/workflows/merge-queue.yml: у джобы
// запись, поэтому событий PR и чекаута кода PR нет.
import { execFileSync, spawn } from 'child_process';
import {
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
  mkdirSync,
} from 'fs';
import { createServer, IncomingMessage, Server, ServerResponse } from 'http';
import { AddressInfo } from 'net';
import { tmpdir } from 'os';
import { join } from 'path';
import { importExport } from './pattern-loader';
import { jobBlocks, triggerBlocks } from './workflow-yaml';

// Реальный git на медленном раннере CI не укладывается в 5 с по умолчанию.
jest.setTimeout(60_000);

const ROOT = process.cwd();
const SCRIPT = join(ROOT, 'scripts', 'merge-queue.mjs');
const REPO = 'o/r';
const BOT = 'github-actions[bot]';
const CI = '.github/workflows/ci.yml';
const AUTOMERGE = '.github/workflows/dependabot-automerge.yml';
const RULES: unknown[] = JSON.parse(
  readFileSync(
    join(ROOT, 'test/fixtures/recorded/github-rules-branch-main.json'),
    'utf8',
  ),
);
const CONTEXTS = (
  RULES as {
    type: string;
    parameters?: { required_status_checks?: { context: string }[] };
  }[]
)
  .filter((r) => r.type === 'required_status_checks')
  .flatMap((r) => r.parameters?.required_status_checks ?? [])
  .map((c) => c.context);

type CheckRun = Record<string, unknown>;
type WfRun = Record<string, unknown>;
type Pr = {
  n: number;
  behind: number;
  checks: CheckRun[];
  author?: string;
  draft?: boolean;
  auto?: boolean;
  label?: string;
  fork?: boolean;
  /** HTTP-ответ update-branch; по умолчанию 202. */
  update?: number;
  /** false — голова после update-branch не меняется. */
  moves?: boolean;
  sha?: string;
  /** Ветка (по умолчанию `b-N`) и тело — у PR-поезда. */
  ref?: string;
  body?: string;
};

// Сколько очередь ждёт мержа свежего зелёного PR — из самого модуля правил.
const GRACE_MS = Number(
  importExport('merge-queue-plan.mjs', 'GREEN_GRACE_MS', '(v) => v'),
);
const PENDING_MS = Number(
  importExport('merge-queue-plan.mjs', 'PENDING_GRACE_MS', '(v) => v'),
);
let seq = 1;
const OLD = new Date(Date.now() - GRACE_MS - 60_000).toISOString();
const checks = (conclusion: string, at = OLD): CheckRun[] =>
  CONTEXTS.map((name) => ({
    id: seq++,
    name,
    app: { id: 15368 },
    status: 'completed',
    conclusion,
    completed_at: at,
  }));
/** Все зелёные, кроме первой обязательной (`backend`). */
const oneOff = (patch: CheckRun): CheckRun[] => [
  ...checks('success').slice(1),
  { ...checks('success')[0], ...patch },
];
const GREEN = checks('success');
const RED = oneOff({ conclusion: 'failure' });
const pendingSince = (at: string) =>
  oneOff({ status: 'in_progress', conclusion: null, started_at: at });
const PENDING = pendingSince(new Date().toISOString());
const CANCELLED = oneOff({ conclusion: 'cancelled' });
const wf = (path: string, actor = BOT, repo = REPO): WfRun => ({
  id: seq++,
  path,
  event: 'pull_request',
  status: 'completed',
  conclusion: 'action_required',
  head_repository: { full_name: repo },
  triggering_actor: { login: actor },
});

let pulls: Pr[] = [];
let rules: unknown[] = RULES;
let runs: Record<string, WfRun[]> = {};
let comments: Record<number, unknown[]> = {};
let writes: string[] = [];
let statuses: Record<string, Record<string, unknown>> = {};
let server: Server;
let base = '';

function setup(prs: Pr[], more: { runs?: typeof runs } = {}): void {
  pulls = prs.map((p) => ({ ...p, sha: `sha-${p.n}` }));
  rules = RULES;
  runs = more.runs ?? {};
  comments = {};
  writes = [];
  statuses = {};
}

function afterUpdate(p: Pr): void {
  if (p.moves === false) return;
  p.sha = `${p.sha}-up`;
  runs[p.sha] = [
    wf(CI),
    wf(AUTOMERGE),
    wf(CI, 'someone'), // не очередь
    wf(CI, BOT, 'x/r'), // форк
  ];
}

function handle(req: IncomingMessage, res: ServerResponse): void {
  let raw = '';
  req.on('data', (d) => (raw += d));
  req.on('end', () => {
    const url = new URL(req.url ?? '/', 'http://x');
    const p = decodeURIComponent(url.pathname).replace(`/repos/${REPO}`, '');
    const send = (code: number, body?: unknown) => {
      res.writeHead(code, { 'content-type': 'application/json' });
      res.end(body === undefined ? '' : JSON.stringify(body));
    };
    const pr = (n: string | number) => pulls.find((x) => x.n === Number(n))!;
    const bySha = (sha: string) => pulls.find((x) => x.sha === sha)!;
    let m: RegExpMatchArray | null;
    // Статус merge-train/wait — отдельный журнал: проверки ниже считают записи очереди.
    if ((m = p.match(/^\/statuses\/(.+)$/)))
      return send(
        201,
        (statuses[m[1]] = JSON.parse(raw) as Record<string, unknown>),
      );
    if ((m = p.match(/^\/commits\/(.+)\/status$/)))
      return send(200, { statuses: statuses[m[1]] ? [statuses[m[1]]] : [] });
    if (req.method !== 'GET') writes.push(`${req.method} ${p} ${raw}`.trim());
    if (p === '/rules/branches/main') return send(200, rules);
    if (p === '/pulls' && url.searchParams.get('state') === 'closed')
      return send(200, []);
    if (p === '/pulls')
      return send(
        200,
        pulls.map((x) => ({
          number: x.n,
          draft: !!x.draft,
          auto_merge: x.auto === false ? null : { merge_method: 'squash' },
          base: { ref: 'main' },
          head: {
            sha: x.sha,
            ref: x.ref ?? `b-${x.n}`,
            repo: { full_name: x.fork ? 'x/r' : REPO },
          },
          labels: x.label ? [{ name: x.label }] : [],
          user: { login: x.author ?? 'gregoryKot' },
          body: x.body ?? '',
          created_at: new Date().toISOString(),
        })),
      );
    if ((m = p.match(/^\/compare\/main\.\.\.(.+)$/)))
      return send(200, { behind_by: bySha(m[1]).behind });
    if ((m = p.match(/^\/commits\/(.+)\/check-runs$/)))
      return send(200, { check_runs: bySha(m[1]).checks });
    if (p.startsWith('/commits/'))
      return send(200, { commit: { committer: { date: OLD } } });
    if (p === '/actions/runs')
      return send(200, {
        workflow_runs: runs[url.searchParams.get('head_sha') ?? ''] ?? [],
      });
    if ((m = p.match(/^\/actions\/runs\/(\d+)\/approve$/))) {
      for (const list of Object.values(runs))
        for (const r of list)
          if (r.id === Number(m[1])) Object.assign(r, { conclusion: null });
      return send(201, {});
    }
    if ((m = p.match(/^\/pulls\/(\d+)\/update-branch$/))) {
      const x = pr(m[1]);
      const code = x.update ?? 202;
      if (code === 202) afterUpdate(x);
      return send(code, { message: 'm' });
    }
    if ((m = p.match(/^\/pulls\/(\d+)$/)))
      return send(200, { head: { sha: pr(m[1]).sha } });
    if (/^\/issues\/\d+\/labels/.test(p)) return send(200, []);
    if ((m = p.match(/^\/issues\/(\d+)\/comments$/)))
      return req.method === 'GET'
        ? send(200, comments[Number(m[1])] ?? [])
        : send(201, {});
    return send(404, { message: `нет заготовки: ${p}` });
  });
}

function run(args: string[] = [], env: Record<string, string> = {}) {
  return new Promise<{ code: number | null; out: string }>((resolve) => {
    const child = spawn(process.execPath, [SCRIPT, ...args], {
      env: {
        PATH: process.env.PATH ?? '',
        GITHUB_API_URL: base,
        GITHUB_REPOSITORY: REPO,
        GITHUB_TOKEN: 't',
        MERGE_QUEUE_POLL_MS: '0',
        ...env,
      },
    });
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    child.on('close', (code) => resolve({ code, out }));
  });
}

const updated = () =>
  writes
    .filter((w) => w.startsWith('PUT'))
    .map((w) => Number(/pulls\/(\d+)/.exec(w)?.[1]));
const approved = () =>
  writes
    .filter((w) => w.includes('/approve'))
    .map((w) => Number(/runs\/(\d+)/.exec(w)?.[1]));
const idsOf = (sha: string, ...picks: number[]) =>
  picks.map((i) => runs[sha][i].id);

beforeAll(async () => {
  server = createServer(handle);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));

describe('merge-queue.mjs: один PR за раз', () => {
  it('подтягивает первого годного (зелёный раньше идущего) и одобряет только прогоны очереди', async () => {
    setup([
      { n: 13, behind: 1, checks: GREEN },
      { n: 5, behind: 3, checks: GREEN, draft: true },
      { n: 6, behind: 3, checks: GREEN, auto: false },
      { n: 7, behind: 3, checks: GREEN, label: 'do-not-merge' },
      { n: 8, behind: 3, checks: GREEN, fork: true },
      { n: 9, behind: 3, checks: RED },
      { n: 10, behind: 3, checks: [] },
      { n: 11, behind: 2, checks: CANCELLED },
      { n: 12, behind: 1, checks: PENDING },
    ]);
    const { code, out } = await run();
    expect(code).toBe(0);
    expect(updated()).toEqual([13]);
    expect(writes[0]).toContain('"expected_head_sha":"sha-13"');
    expect(approved()).toEqual(idsOf('sha-13-up', 0, 1));
    expect(out).toContain('#9: отстаёт на 3, обязательные проверки — red');
    expect(out).toContain(
      '#11: отстаёт на 2, обязательные проверки — cancelled',
    );
    expect(out).toContain(
      'подтянут (sha-13 → sha-13-up), одобрено прогонов: 2',
    );
  });

  it('перезапуск зелёный после красного — не красный', async () => {
    // id у перезапуска больше: он и есть последний прогон проверки.
    setup([{ n: 4, behind: 1, checks: [...RED, ...checks('success')] }]);
    await run();
    expect(updated()).toEqual([4]);
  });

  it('в полёте — свежий PR с идущим CI, чей бы пуш ни был; зависший дольше PENDING_GRACE_MS не держит', async () => {
    const prs: Pr[] = [
      { n: 3, behind: 0, checks: PENDING },
      { n: 4, behind: 2, checks: GREEN },
    ];
    for (const author of [undefined, 'someone']) {
      setup([{ ...prs[0], author }, prs[1]]);
      const { out } = await run();
      expect(writes).toEqual([]);
      expect(out).toContain('#3 в полёте');
    }

    const ago = (ms: number) => new Date(Date.now() - ms).toISOString();
    setup([
      { ...prs[0], checks: pendingSince(ago(PENDING_MS - 60_000)) },
      prs[1],
    ]);
    await run();
    expect(updated()).toEqual([]);
    setup([
      { ...prs[0], checks: pendingSince(ago(PENDING_MS + 60_000)) },
      prs[1],
    ]);
    await run();
    expect(updated()).toEqual([4]);
  });

  it('отменённые проверки у отставшего — update-branch, без конфликта не молчит; у свежего — предупреждение', async () => {
    setup([
      { n: 3, behind: 0, checks: CANCELLED },
      { n: 4, behind: 2, checks: CANCELLED },
    ]);
    const { out } = await run();
    expect(updated()).toEqual([4]);
    expect(out).toContain('::warning::#3: проверки отменены на свежей голове');
  });

  it('без прогона и без конфликта: пропуск оставляет строку в логе', async () => {
    setup([{ n: 4, behind: 2, checks: [] }]);
    const { out } = await run();
    expect(updated()).toEqual([]);
    expect(out).toContain('#4: без прогона и без конфликта — пропуск');
  });

  it('порядок готовности: раньше позеленевший — первым, идущий — после зелёных', async () => {
    const at = (min: number) =>
      checks('success', new Date(Date.parse(OLD) - min * 60_000).toISOString());
    setup([
      { n: 4, behind: 1, checks: PENDING },
      { n: 5, behind: 1, checks: at(1), update: 422 },
      { n: 6, behind: 1, checks: at(9), update: 422 },
    ]);
    await run();
    expect(updated()).toEqual([6, 5, 4]);
  });

  it('только что позеленевший свежий ждёт мержа, зависший дольше GREEN_GRACE_MS очередь не держит', async () => {
    const now = checks('success', new Date().toISOString());
    setup([
      { n: 3, behind: 0, checks: now },
      { n: 4, behind: 1, checks: GREEN },
    ]);
    await run();
    expect(writes).toEqual([]);
    setup([
      { n: 3, behind: 0, checks: GREEN },
      { n: 4, behind: 1, checks: GREEN },
    ]);
    await run();
    expect(updated()).toEqual([4]);
  });

  it('конфликт (422) — пропуск к следующему', async () => {
    setup([
      { n: 4, behind: 1, checks: GREEN, update: 422 },
      { n: 5, behind: 1, checks: GREEN },
    ]);
    const { out } = await run();
    expect(updated()).toEqual([4, 5]);
    expect(out).toContain('#4: update-branch отказал (422');
  });

  it('иной отказ: бот-PR просит пересборку раз на голову, PR агента — предупреждение', async () => {
    const prs = (author?: string): Pr[] => [
      { n: 4, behind: 1, checks: GREEN, update: 403, author },
      { n: 5, behind: 1, checks: GREEN },
    ];
    setup(prs('dependabot[bot]'));
    await run();
    expect(writes[writes.length - 1]).toContain('POST /issues/4/comments');
    expect(writes[writes.length - 1]).toContain('@dependabot recreate');
    expect(updated()).toEqual([4]);

    setup(prs('dependabot[bot]'));
    const later = new Date(Date.parse(OLD) + 1000).toISOString();
    comments[4] = [
      { user: { login: BOT }, body: '@dependabot recreate', created_at: later },
    ];
    await run();
    expect(updated()).toEqual([4, 5]);
    expect(writes.some((w) => w.includes('comments'))).toBe(false);

    setup(prs());
    const { out } = await run();
    expect(out).toContain('::warning::#4: update-branch HTTP 403');
    expect(updated()).toEqual([4, 5]);
  });

  it('свежий PR без прогона: одобряет прогон очереди и ждёт его, чужой и форковый — нет', async () => {
    const mine = [wf(CI), wf(CI, 'someone'), wf(CI, BOT, 'x/r')];
    setup(
      [
        { n: 3, behind: 0, checks: [] },
        { n: 4, behind: 1, checks: GREEN },
      ],
      { runs: { 'sha-3': mine } },
    );
    await run();
    expect(approved()).toEqual([mine[0].id]);
    expect(updated()).toEqual([]);

    setup(
      [
        { n: 3, behind: 0, checks: [] },
        { n: 4, behind: 1, checks: GREEN },
      ],
      { runs: { 'sha-3': [wf(CI, 'someone')] } },
    );
    await run();
    expect(approved()).toEqual(idsOf('sha-4-up', 0, 1));
    expect(updated()).toEqual([4]);
  });

  it('merge-train/wait в ruleset: зелёный судят по check runs без него, вне стоянки статус зелёный', async () => {
    setup([
      { n: 4, behind: 1, checks: GREEN },
      { n: 5, behind: 0, checks: RED },
    ]);
    const wait = { context: 'merge-train/wait', integration_id: 15368 };
    rules = (
      RULES as { type: string; parameters?: Record<string, unknown> }[]
    ).map((r) =>
      r.type === 'required_status_checks'
        ? {
            ...r,
            parameters: {
              ...r.parameters,
              required_status_checks: [
                ...(r.parameters!.required_status_checks as unknown[]),
                wait,
              ],
            },
          }
        : r,
    );
    const { code } = await run();
    expect(code).toBe(0);
    expect(updated()).toEqual([4]);
    expect(statuses['sha-4-up']).toMatchObject({
      context: 'merge-train/wait',
      state: 'success',
    });
    expect(statuses['sha-5']).toMatchObject({ state: 'success' });
  });

  it('--dry-run ничего не пишет', async () => {
    setup([{ n: 4, behind: 1, checks: GREEN }]);
    const { out } = await run(['--dry-run']);
    expect(writes).toEqual([]);
    expect(statuses).toEqual({});
    expect(out).toContain('dry-run: подтянул бы #4');
  });

  it('голова не сменилась — красный выход', async () => {
    setup([{ n: 4, behind: 1, checks: GREEN, moves: false }]);
    const { code, out } = await run();
    expect(code).toBe(1);
    expect(out).toContain('::error::merge-queue: #4: голова не сменилась');
  });

  it('в ruleset нет обязательных проверок — красный выход, ничего не трогает', async () => {
    setup([{ n: 4, behind: 1, checks: GREEN }]);
    rules = [];
    const { code } = await run();
    expect(code).toBe(1);
    expect(writes).toEqual([]);
  });
});

// Настоящие репозитории во временном каталоге: origin (bare), клон очереди и
// ветка PR b-4. Драйверы и запасные атрибуты — настоящие, из scripts/ и
// .gitattributes этого репозитория.
describe('merge-queue.mjs: конфликт с main', () => {
  const BACKLOG = 'docs/BACKLOG.md';
  const SIZES = 'scripts/file-size-baseline.json';
  let tmp = '';
  let origin = '';
  let clone = '';
  const git = (cwd: string, ...args: string[]) =>
    execFileSync(
      'git',
      ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args],
      { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'pipe'] },
    ).trim();
  const commit = (files: Record<string, string>, msg: string) => {
    for (const [name, text] of Object.entries(files))
      writeFileSync(join(tmp, 'seed', name), text);
    git(join(tmp, 'seed'), 'add', '-A');
    git(join(tmp, 'seed'), 'commit', '-q', '-m', msg);
  };
  const backlog = (...done: string[]) =>
    [
      '## Следующее',
      '- ⬜ дело',
      '',
      '## Сделано',
      ...done,
      '- ✅ старое',
      '',
    ].join('\n');
  const sizes = (n: number) =>
    JSON.stringify({ 'src/a.ts': n, 'src/b.ts': 5 }, null, 2) + '\n';
  const show = (ref: string, file: string) =>
    git(origin, 'show', `${ref}:${file}`);

  /** main и ветка PR разошлись: бэклог и бейслайн — всегда, `code` — ещё и в коде. */
  function diverge(opts: { code?: boolean; quiet?: boolean } = {}): string {
    tmp = mkdtempSync(join(tmpdir(), 'mq-conflict-'));
    origin = join(tmp, 'origin.git');
    clone = join(tmp, 'clone');
    const seed = join(tmp, 'seed');
    git(tmp, 'init', '-q', '--bare', '-b', 'main', origin);
    git(tmp, 'clone', '-q', origin, seed);
    mkdirSync(join(seed, 'docs'));
    mkdirSync(join(seed, 'scripts'));
    git(seed, 'checkout', '-q', '-b', 'main');
    commit(
      {
        [BACKLOG]: backlog(),
        [SIZES]: sizes(10),
        'x.ts': 'a\n',
        'y.ts': 'y\n',
      },
      'база',
    );
    git(seed, 'push', '-q', 'origin', 'main');
    git(seed, 'checkout', '-q', '-b', 'b-4');
    commit(
      opts.quiet
        ? { 'y.ts': 'y2\n' }
        : {
            [BACKLOG]: backlog('- ✅ ветка'),
            [SIZES]: sizes(12),
            ...(opts.code ? { 'x.ts': 'ветка\n' } : {}),
          },
      'ветка',
    );
    git(seed, 'push', '-q', 'origin', 'b-4');
    git(seed, 'checkout', '-q', 'main');
    commit(
      { [BACKLOG]: backlog('- ✅ main'), [SIZES]: sizes(11), 'x.ts': 'main\n' },
      'main',
    );
    git(seed, 'push', '-q', 'origin', 'main');
    git(tmp, 'clone', '-q', origin, clone);
    return git(origin, 'rev-parse', 'b-4');
  }
  const queue = (pr: Pr, sha: string) => {
    setup([pr]);
    pulls[0].sha = sha;
    return run([], { MERGE_QUEUE_GIT_DIR: clone });
  };
  afterEach(() => rmSync(tmp, { recursive: true, force: true }));

  it('конфликт только в бэклоге и бейслайне: main влит драйверами и запушен в ветку PR', async () => {
    const sha = diverge();
    const { code, out } = await queue(
      { n: 4, behind: 1, checks: GREEN, update: 422, label: 'merge-conflict' },
      sha,
    );
    expect(code).toBe(0);
    expect(out).toContain('#4: отставал на 1, main влит очередью');
    expect(git(origin, 'rev-parse', 'b-4^1')).toBe(sha);
    expect(git(origin, 'rev-parse', 'b-4^2')).toBe(
      git(origin, 'rev-parse', 'main'),
    );
    expect(show('b-4', BACKLOG)).toContain(
      '- ✅ main\n- ✅ ветка\n- ✅ старое',
    );
    // счётчик складывается: 10 + (12 − 10) + (11 − 10)
    expect(JSON.parse(show('b-4', SIZES))['src/a.ts']).toBe(13);
    expect(writes.filter((w) => !w.startsWith('PUT'))).toEqual([
      'DELETE /issues/4/labels/merge-conflict',
    ]);
  });

  it('конфликт в коде: ветка не тронута, комментарий с файлами и метка — один раз', async () => {
    const sha = diverge({ code: true });
    const { out } = await queue({ n: 4, behind: 1, checks: [] }, sha);
    expect(out).toContain('#4: конфликт в x.ts — нужен автор');
    expect(git(origin, 'rev-parse', 'b-4')).toBe(sha);
    expect(writes).toHaveLength(2);
    expect(writes[0]).toContain('POST /issues/4/comments');
    expect(writes[0]).toContain('конфликт с `main` в `x.ts` (');
    expect(writes[1]).toBe(
      'POST /issues/4/labels {"labels":["merge-conflict"]}',
    );

    await queue({ n: 4, behind: 1, checks: [], label: 'merge-conflict' }, sha);
    expect(writes).toEqual([]);
  });

  it('PR без прогона: конфликт в бейслайне сводится, а ветку без конфликта очередь не трогает', async () => {
    const sha = diverge();
    await queue({ n: 4, behind: 1, checks: [] }, sha);
    expect(git(origin, 'rev-parse', 'b-4^1')).toBe(sha);

    rmSync(tmp, { recursive: true, force: true });
    const calm = diverge({ quiet: true });
    await queue({ n: 4, behind: 1, checks: [] }, calm);
    expect(git(origin, 'rev-parse', 'b-4')).toBe(calm);
    expect(writes).toEqual([]);
  });

  it('пока ждут PR в полёте: конфликт бейслайна у PR без прогона сводится', async () => {
    const sha = diverge();
    setup([
      { n: 4, behind: 1, checks: [] },
      { n: 6, behind: 0, checks: PENDING },
    ]);
    pulls[0].sha = sha;
    const { out } = await run([], { MERGE_QUEUE_GIT_DIR: clone });
    expect(out).toContain('#4: отставал на 1, main влит очередью');
    expect(git(origin, 'rev-parse', 'b-4^1')).toBe(sha);
    expect(updated()).toEqual([]);
  });

  describe('пока едет поезд', () => {
    // Поезд #9 везёт #5; #4 — вне поезда, без прогона (конфликт с main).
    const riding = (sha: string, trainChecks: CheckRun[]) => {
      setup([
        { n: 4, behind: 1, checks: [] },
        { n: 5, behind: 1, checks: [], auto: false },
        {
          n: 9,
          behind: 0,
          checks: trainChecks,
          author: BOT,
          ref: 'merge-train/t',
          body: '<!-- merge-train: 5@sha-5 -->',
        },
      ]);
      pulls[0].sha = sha;
      return run([], { MERGE_QUEUE_GIT_DIR: clone, MERGE_TRAIN: 'on' });
    };

    // Парковка PR вне поезда (метка train-wait, снятие auto-merge) — работа поезда, не очереди.
    const beyondParking = () =>
      writes.filter(
        (w) => !w.includes('train-wait') && !w.includes('/graphql'),
      );

    it('конфликт бейслайна у PR вне поезда сводится, пассажир и поезд не тронуты', async () => {
      const sha = diverge();
      const { code, out } = await riding(sha, PENDING);
      expect(code).toBe(0);
      expect(out).toContain('#4: отставал на 1, main влит очередью');
      expect(git(origin, 'rev-parse', 'b-4^1')).toBe(sha);
      expect(JSON.parse(show('b-4', SIZES))['src/a.ts']).toBe(13);
      // пассажир #5 тоже отстал и без прогона, но его ведёт поезд
      expect(out).not.toMatch(/#5: (слияние|конфликт|отставал)/);
      expect(beyondParking()).toEqual([]);
    });

    it('конфликт в коде — комментарий автору; CI поезда ещё не идёт — ветку не трогают', async () => {
      const code = diverge({ code: true });
      const { out } = await riding(code, PENDING);
      expect(out).toContain('#4: конфликт в x.ts — нужен автор');
      expect(git(origin, 'rev-parse', 'b-4')).toBe(code);
      expect(out).toContain('#9 в полёте');

      rmSync(tmp, { recursive: true, force: true });
      const sha = diverge();
      await riding(sha, []);
      expect(git(origin, 'rev-parse', 'b-4')).toBe(sha);
      expect(beyondParking()).toEqual([]);
    });
  });

  it('голова PR уже другая или клона нет — пропуск без записи', async () => {
    diverge();
    const { out } = await queue(
      { n: 4, behind: 1, checks: GREEN, update: 422 },
      'f'.repeat(40),
    );
    expect(out).toContain('Подтягивать некого');
    expect(writes.filter((w) => !w.startsWith('PUT'))).toEqual([]);
  });

  it('main правил workflow: бот такое запушить не вправе — комментарий автору, ветка не тронута', async () => {
    diverge();
    mkdirSync(join(tmp, 'seed', '.github', 'workflows'), { recursive: true });
    commit({ '.github/workflows/ci.yml': 'on: push\n' }, 'workflow');
    git(join(tmp, 'seed'), 'push', '-q', 'origin', 'main');
    const sha = git(origin, 'rev-parse', 'b-4');
    await queue({ n: 4, behind: 2, checks: GREEN, update: 422 }, sha);
    expect(git(origin, 'rev-parse', 'b-4')).toBe(sha);
    expect(writes[1]).toContain('`.github/workflows/ci.yml`');
  });

  it('движок исполняет оба модуля, а имена драйверов сведения — те же, что в .gitattributes', () => {
    const engine = readFileSync(SCRIPT, 'utf8');
    for (const part of ['merge-queue-api.mjs', 'merge-queue-conflict.mjs'])
      expect(engine).toContain(`from './${part}'`);
    const drivers: string[] = JSON.parse(
      importExport(
        'merge-drivers-check.mjs',
        'driverConfig',
        "(f) => f('/s').filter((a) => a !== '-c').map((a) => a.split('.')[1])",
      ),
    );
    const used = new Set(
      [
        ...readFileSync(join(ROOT, '.gitattributes'), 'utf8').matchAll(
          /^[^#\n]*merge=([\w-]+)/gm,
        ),
      ].map((m) => m[1]),
    );
    used.delete('union');
    expect([...used].sort()).toEqual(drivers.sort());
  });

  // Ветка PR отведена до починки: в её .gitattributes бэклог ещё `union`.
  it('бэклог: строка, закрытая в main, не воскресает и у ветки со старым merge=union', async () => {
    const open = (...rows: string[]) =>
      backlog().replace('- ⬜ дело', rows.join('\n'));
    const sha = diverge();
    const seed = join(tmp, 'seed');
    git(seed, 'checkout', '-q', '-B', 'main', 'main~1');
    commit(
      {
        '.gitattributes': `${BACKLOG} merge=union\n`,
        [BACKLOG]: open('- ⬜ a', '- ⬜ b', '- ⬜ c'),
      },
      'база 2',
    );
    git(seed, 'checkout', '-q', '-B', 'b-4');
    commit({ [BACKLOG]: open('- ⬜ a', '- ⬜ c', '- ✅ b (ветка)') }, 'ветка');
    git(seed, 'checkout', '-q', 'main');
    commit({ [BACKLOG]: open('- ⬜ a', '- ⬜ b', '- ✅ c (main)') }, 'main');
    git(seed, 'push', '-q', '--force', 'origin', 'main', 'b-4');
    expect(sha).not.toBe(git(origin, 'rev-parse', 'b-4'));
    await queue(
      { n: 4, behind: 1, checks: GREEN, update: 422 },
      git(origin, 'rev-parse', 'b-4'),
    );
    expect(show('b-4', BACKLOG)).toBe(
      open('- ⬜ a', '- ✅ c (main)', '- ✅ b (ветка)').trimEnd(),
    );
  });

  it('--dry-run конфликт не пушит и не комментирует', async () => {
    const sha = diverge({ code: true });
    setup([{ n: 4, behind: 1, checks: [] }]);
    pulls[0].sha = sha;
    await run(['--dry-run'], { MERGE_QUEUE_GIT_DIR: clone });
    expect(writes).toEqual([]);
    expect(git(origin, 'rev-parse', 'b-4')).toBe(sha);
  });
});

describe('merge-queue.yml: запись есть, событий и чекаута кода PR нет', () => {
  const real = readFileSync(
    join(ROOT, '.github', 'workflows', 'merge-queue.yml'),
    'utf8',
  );
  const violations = (text: string): string[] => {
    const on = triggerBlocks(text);
    const bad = ['pull_request', 'pull_request_target']
      .filter((e) => e in on)
      .map((e) => `слушает ${e}`);
    // Код не main (дерево поезда) исполняет только джоба без права записи.
    const jobs = jobBlocks(text);
    for (const [name, body] of Object.entries(jobs))
      if (/^\s+ref:/m.test(body) && /: write\b/.test(body))
        bad.push(`${name}: чекаут с ref: — код не main`);
    if (!jobs.queue?.includes('node scripts/merge-queue.mjs'))
      bad.push('не тот скрипт');
    return bad;
  };

  it('настоящий воркфлоу: push, CI, расписание и dispatch; чекаут main', () => {
    expect(Object.keys(triggerBlocks(real))).toEqual([
      'push',
      'workflow_run',
      'schedule',
      'workflow_dispatch',
    ]);
    expect(violations(real)).toEqual([]);
    // Контроль: поезд собирает джоба с `ref:` — и у неё только чтение.
    expect(jobBlocks(real)['train-baselines']).toMatch(/^\s+ref:/m);
    // Поезд включён, пока переменная репозитория не скажет иное.
    expect(real).toContain("MERGE_TRAIN: ${{ vars.MERGE_TRAIN || 'on' }}");
  });

  it('красный: события PR и чекаут головы PR', () => {
    const loose = real
      .replace(
        '  workflow_dispatch:',
        '  pull_request:\n  pull_request_target:\n  workflow_dispatch:',
      )
      .replace(
        '          persist-credentials: true',
        '          persist-credentials: true\n          ref: ${{ github.event.workflow_run.head_sha }}',
      );
    expect(violations(loose)).toEqual([
      'слушает pull_request',
      'слушает pull_request_target',
      'queue: чекаут с ref: — код не main',
    ]);
  });
});
