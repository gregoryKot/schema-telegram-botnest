// Поезд очереди мержа (scripts/merge-train*.mjs): движок исполняется
// по-настоящему — против локального сервера, изображающего GitHub API, и
// настоящего git-клона с драйверами сведения. Правила — чистые функции
// merge-train-plan.mjs. Каждое решение — оба исхода.
import { execFileSync, spawn } from 'child_process';
import {
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from 'fs';
import { createServer, IncomingMessage, Server, ServerResponse } from 'http';
import { AddressInfo } from 'net';
import { tmpdir } from 'os';
import { dirname, join } from 'path';
import { importExport } from './pattern-loader';

// Реальный git на медленном раннере CI не укладывается в 5 с по умолчанию.
jest.setTimeout(60_000);

const ROOT = process.cwd();
const REPO = 'o/r';
const BOT = 'github-actions[bot]';
const CI = '.github/workflows/ci.yml';
const SIZES = 'scripts/file-size-baseline.json';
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

type Json = Record<string, unknown>;
type Pull = {
  n: number;
  sha: string;
  ref: string;
  behind: number;
  checks: Json[];
  login?: string;
  auto?: boolean;
  labels?: string[];
  body?: string;
  title?: string;
  state?: string;
  merged?: boolean;
  created?: string;
};

let seq = 1;
const HOUR_AGO = new Date(Date.now() - 3_600_000).toISOString();
const checks = (conclusion: string, at = HOUR_AGO): Json[] =>
  CONTEXTS.map((name) => ({
    id: seq++,
    name,
    app: { id: 15368 },
    status: 'completed',
    conclusion,
    completed_at: at,
  }));
const pending = (): Json[] => [
  ...checks('success').slice(1),
  {
    ...checks('success')[0],
    status: 'in_progress',
    conclusion: null,
    started_at: new Date().toISOString(),
  },
];
const red = (): Json[] => [
  ...checks('success').slice(1),
  { ...checks('failure')[0], id: 9001 },
];

/** Вызов чистой функции правил в настоящем модуле. */
const rule = <T>(name: string, ...args: unknown[]): T =>
  JSON.parse(
    importExport(
      'merge-train-plan.mjs',
      name,
      `(fn) => fn(...${JSON.stringify(args)}) ?? null`,
    ),
  ) as T;

let pulls: Pull[] = [];
let runs: Record<string, Json[]> = {};
let files: Record<number, string[]> = {};
let notes: Record<number, Json[]> = {};
let writes: string[] = [];
/** Статус merge-train/wait по голове — отдельно от `writes`. */
let statuses: Record<string, Json> = {};
let createStatus = 201;
/** Живых прогонов будильника (merge-train-wake.yml). */
let wakeLive = 1;
let gqlFail = 0;
/** PR, чей update-branch проходит (по умолчанию — 422): голова сменилась, отставания нет. */
let updateOk = new Set<number>();
let server: Server;
let base = '';
let tmp = '';
let origin = '';
let clone = '';

const git = (cwd: string, ...args: string[]) =>
  execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], {
    cwd,
    encoding: 'utf8',
    stdio: ['ignore', 'pipe', 'pipe'],
  }).trim();
const show = (ref: string, file: string) =>
  git(origin, 'show', `${ref}:${file}`);
const sizes = (extra: Record<string, number> = {}) =>
  JSON.stringify({ 'a.ts': 1, ...extra, 'z.ts': 1 }, null, 2) + '\n';

/** origin: main ушёл вперёд на коммит; ветка b-N правит свой файл и свой ключ бейслайна. */
function repo(branches: Record<number, Record<string, string>>): void {
  origin = join(tmp, 'origin.git');
  clone = join(tmp, 'clone');
  const seed = join(tmp, 'seed');
  const commit = (tree: Record<string, string>, msg: string) => {
    for (const [name, text] of Object.entries(tree)) {
      mkdirSync(dirname(join(seed, name)), { recursive: true });
      writeFileSync(join(seed, name), text);
    }
    git(seed, 'add', '-A');
    git(seed, 'commit', '-q', '-m', msg);
  };
  git(tmp, 'init', '-q', '--bare', '-b', 'main', origin);
  git(tmp, 'clone', '-q', origin, seed);
  git(seed, 'checkout', '-q', '-b', 'main');
  commit({ [SIZES]: sizes(), 'x.ts': 'x\n', 'y.ts': 'y\n' }, 'база');
  git(seed, 'push', '-q', 'origin', 'main');
  for (const [n, tree] of Object.entries(branches)) {
    git(seed, 'checkout', '-q', '-b', `b-${n}`, 'main');
    commit(
      {
        [`f${n}.ts`]: `${n}\n`,
        [SIZES]: sizes({ [`f${n}.ts`]: Number(n) }),
        ...tree,
      },
      `ветка ${n}`,
    );
    git(seed, 'push', '-q', 'origin', `b-${n}`);
  }
  git(seed, 'checkout', '-q', 'main');
  commit({ 'x.ts': 'main\n' }, 'main ушёл');
  git(seed, 'push', '-q', 'origin', 'main');
  git(tmp, 'clone', '-q', origin, clone);
}

/** Зелёный отставший PR с auto-merge на ветке b-N. */
const car = (n: number, more: Partial<Pull> = {}): Pull => ({
  n,
  ref: `b-${n}`,
  sha: origin ? git(origin, 'rev-parse', `b-${n}`) : `sha-${n}`,
  behind: 1,
  checks: checks('success'),
  title: `Дело ${n}`,
  ...more,
});
const mark = (...cars: Pull[]) =>
  `<!-- merge-train: ${cars.map((c) => `${c.n}@${c.sha}`).join(' ')} -->`;
/** Открытый поезд #50 из пассажиров (их auto-merge уже снят). */
function train(cars: Pull[], more: Partial<Pull> = {}): Pull {
  for (const c of cars) c.auto = false;
  return {
    n: 50,
    ref: 'merge-train/t',
    sha: 'sha-50',
    login: BOT,
    auto: false,
    behind: 0,
    checks: pending(),
    body: mark(...cars),
    ...more,
  };
}

function setup(list: Pull[]): void {
  pulls = list;
  runs = {};
  files = {};
  notes = {};
  writes = [];
  statuses = {};
  createStatus = 201;
  wakeLive = 1;
  gqlFail = 0;
  updateOk = new Set();
}

const raw = (x: Pull) => ({
  number: x.n,
  node_id: `node-${x.n}`,
  title: x.title ?? `PR ${x.n}`,
  body: x.body ?? '',
  state: x.state ?? 'open',
  draft: false,
  auto_merge: x.auto === false ? null : { merge_method: 'squash' },
  merged_at: x.merged ? HOUR_AGO : null,
  created_at: x.created ?? new Date().toISOString(),
  base: { ref: 'main' },
  head: { sha: x.sha, ref: x.ref, repo: { full_name: REPO } },
  labels: (x.labels ?? []).map((name) => ({ name })),
  user: { login: x.login ?? 'gregoryKot' },
});

function handle(req: IncomingMessage, res: ServerResponse): void {
  let body = '';
  req.on('data', (d) => (body += d));
  req.on('end', () => {
    const url = new URL(req.url ?? '/', 'http://x');
    const p = decodeURIComponent(url.pathname).replace(`/repos/${REPO}`, '');
    const send = (code: number, data?: unknown) => {
      res.writeHead(code, { 'content-type': 'application/json' });
      res.end(data === undefined ? '' : JSON.stringify(data));
    };
    const pr = (n: string | number) => pulls.find((x) => x.n === Number(n))!;
    const get = req.method === 'GET';
    let m: RegExpMatchArray | null;
    if ((m = p.match(/^\/statuses\/(.+)$/)))
      return send(201, (statuses[m[1]] = JSON.parse(body) as Json));
    if ((m = p.match(/^\/commits\/(.+)\/status$/)))
      return send(200, { statuses: statuses[m[1]] ? [statuses[m[1]]] : [] });
    if (!get) writes.push(`${req.method} ${p} ${body}`.trim());
    if (p === '/rules/branches/main') return send(200, RULES);
    if (p === '/pulls' && get) {
      const state = url.searchParams.get('state');
      return send(
        200,
        pulls.filter((x) => (x.state ?? 'open') === state).map(raw),
      );
    }
    if (p === '/pulls') {
      if (createStatus !== 201)
        return send(createStatus, { message: 'нельзя' });
      const made = JSON.parse(body) as {
        head: string;
        body: string;
        title: string;
      };
      const sha = git(origin, 'rev-parse', made.head);
      pulls.push({
        n: 77,
        ref: made.head,
        sha,
        login: BOT,
        auto: false,
        behind: 0,
        checks: [],
        body: made.body,
        title: made.title,
      });
      runs[sha] = [
        {
          id: 700,
          path: CI,
          event: 'pull_request',
          conclusion: 'action_required',
          head_repository: { full_name: REPO },
          triggering_actor: { login: BOT },
        },
      ];
      return send(201, { number: 77 });
    }
    if (p === '/graphql') {
      const q = JSON.parse(body) as {
        query: string;
        variables: { id: string };
      };
      const target = pr(q.variables.id.replace('node-', ''));
      if (target.n === gqlFail)
        return send(200, { errors: [{ message: 'нельзя' }] });
      target.auto = q.query.includes('enablePullRequestAutoMerge');
      return send(200, { data: {} });
    }
    if ((m = p.match(/^\/compare\/main\.\.\.(.+)$/))) {
      const x = pulls.find((y) => y.sha === m![1])!;
      const list = (files[x.n] ?? []).map((filename) => ({ filename }));
      return send(200, { behind_by: x.behind, files: list });
    }
    if ((m = p.match(/^\/commits\/(.+)\/check-runs$/)))
      return send(200, {
        check_runs: pulls.find((x) => x.sha === m![1])!.checks,
      });
    if ((m = p.match(/^\/check-runs\/(\d+)\/annotations$/)))
      return send(200, notes[Number(m[1])] ?? []);
    if (p === '/actions/workflows/merge-train-wake.yml/runs')
      return send(200, {
        total_count: url.searchParams.get('status') === 'queued' ? 0 : wakeLive,
      });
    if (p === '/actions/runs')
      return send(200, {
        workflow_runs: runs[url.searchParams.get('head_sha') ?? ''] ?? [],
      });
    if (
      /^\/actions\/(runs\/\d+\/(approve|cancel)|workflows\/.+\/dispatches)$/.test(
        p,
      )
    )
      return send(201, {});
    if ((m = p.match(/^\/pulls\/(\d+)\/files$/)))
      return send(
        200,
        (files[Number(m[1])] ?? []).map((filename) => ({ filename })),
      );
    if ((m = p.match(/^\/pulls\/(\d+)\/update-branch$/))) {
      if (!updateOk.has(Number(m[1])))
        return send(422, { message: 'конфликт' });
      Object.assign(pr(m[1]), { sha: `${pr(m[1]).sha}-m`, behind: 0 });
      return send(202, {});
    }
    if ((m = p.match(/^\/pulls\/(\d+)\/merge$/)))
      return send(200, { merged: (pr(m[1]).merged = true) });
    if ((m = p.match(/^\/pulls\/(\d+)$/))) {
      if (!get) pr(m[1]).state = 'closed';
      return send(200, raw(pr(m[1])));
    }
    // Метки живут на PR: свежий список в конце прогона видит стоянку.
    if ((m = p.match(/^\/issues\/(\d+)\/labels(?:\/(.+))?$/)) && !get) {
      const x = pr(m[1]);
      const names = m[2]
        ? []
        : (JSON.parse(body) as { labels: string[] }).labels;
      if (x)
        x.labels = [...(x.labels ?? []).filter((l) => l !== m![2]), ...names];
    }
    if (
      /^\/issues\/\d+\/(labels|comments)/.test(p) ||
      p.startsWith('/git/refs/')
    )
      return send(get ? 200 : 201, []);
    return send(404, { message: `нет заготовки: ${p}` });
  });
}

function run(script: string, env: Record<string, string> = {}) {
  return new Promise<{ code: number | null; out: string }>((resolve) => {
    const child = spawn(
      process.execPath,
      [join(ROOT, 'scripts', script), ...(env.ARGS ? [env.ARGS] : [])],
      {
        env: {
          PATH: process.env.PATH ?? '',
          GITHUB_API_URL: base,
          GITHUB_REPOSITORY: REPO,
          GITHUB_TOKEN: 't',
          MERGE_QUEUE_POLL_MS: '0',
          MERGE_QUEUE_GIT_DIR: clone,
          MERGE_TRAIN: 'on',
          GITHUB_OUTPUT: join(tmp, 'output'),
          ...env,
        },
      },
    );
    let out = '';
    child.stdout.on('data', (d) => (out += d));
    child.stderr.on('data', (d) => (out += d));
    child.on('close', (code) => resolve({ code, out }));
  });
}
const queue = (env: Record<string, string> = {}) => run('merge-queue.mjs', env);
/** Номера PR, которых коснулась запись с таким началом (`POST /issues/` и т.п.). */
const touched = (start: string, has = '') =>
  writes
    .filter((w) => w.startsWith(start) && w.includes(has))
    .map((w) => Number(/\/(?:pulls|issues)\/(\d+)/.exec(w)?.[1]));
const autoMerge = (on: boolean) =>
  writes
    .filter((w) =>
      w.includes(
        on ? 'enablePullRequestAutoMerge' : 'disablePullRequestAutoMerge',
      ),
    )
    .map((w) => Number(/node-(\d+)/.exec(w)?.[1]));
/** Статус merge-train/wait на голове PR: состояние и текст. */
const wait = (x: Pull | string) => {
  const st = statuses[typeof x === 'string' ? x : x.sha];
  return st && `${String(st.state)}: ${String(st.description)}`;
};
const created = () => writes.filter((w) => w.startsWith('POST /pulls ')).length;

beforeAll(async () => {
  server = createServer(handle);
  await new Promise<void>((r) => server.listen(0, '127.0.0.1', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});
afterAll(() => new Promise<void>((r) => server.close(() => r())));
beforeEach(() => {
  origin = '';
  clone = '';
  tmp = mkdtempSync(join(tmpdir(), 'merge-train-'));
});
afterEach(() => rmSync(tmp, { recursive: true, force: true }));

describe('поезд: сборка', () => {
  it('два зелёных отставших едут одной веткой: auto-merge снят, когда состав уже записан в PR, бейслайн сведён драйвером, правка workflow — мимо', async () => {
    repo({ 1: {}, 2: {}, 3: { '.github/workflows/w.yml': 'on: push\n' } });
    setup([car(1), car(2), car(3)]);
    const { code, out } = await queue();
    expect(code).toBe(0);
    expect(out).toContain('#3: в поезд не вошёл (правит workflow)');
    expect(out).toContain('Поезд #77 собран: #1, #2');
    expect(autoMerge(false)).toEqual([1, 2]);
    expect(touched('POST /issues/', 'Едет в поезде #77')).toEqual([1, 2]);
    const open = writes.findIndex((w) => w.startsWith('POST /pulls '));
    expect(
      writes.findIndex((w) => w.includes('disablePullRequestAutoMerge')),
    ).toBeGreaterThan(open);
    const made = pulls.find((p) => p.n === 77)!;
    expect(made.title).toBe('Поезд: #1, #2');
    expect(made.body).toContain(mark(pulls[0], pulls[1]));
    expect(JSON.parse(show(made.ref, SIZES))).toEqual({
      'a.ts': 1,
      'f1.ts': 1,
      'f2.ts': 2,
      'z.ts': 1,
    });
    expect(show(made.ref, 'x.ts')).toBe('main');
    expect(readFileSync(join(tmp, 'output'), 'utf8')).toBe(
      `train_pr=77\ntrain_ref=${made.ref}\n`,
    );
    expect(touched('PUT ')).toEqual([]);
    // Ручной мерж пассажира закрыт обязательной проверкой; поезду и оставшемуся — зелёная.
    expect(
      [1, 2, 3, 77].map((n) => wait(pulls.find((p) => p.n === n)!)),
    ).toEqual([
      'failure: Едет в поезде #77, мержит очередь',
      'failure: Едет в поезде #77, мержит очередь',
      'failure: Ждёт поезд #77, руками не мержить',
      'success: Поезд не ждёт',
    ]);
  });

  it('выключатель: без MERGE_TRAIN=on те же PR идут по одному', async () => {
    repo({ 1: {}, 2: {} });
    setup([car(1), car(2)]);
    await queue({ MERGE_TRAIN: '' });
    expect(created()).toBe(0);
    expect(autoMerge(false)).toEqual([]);
    expect(touched('PUT ', 'update-branch')[0]).toBe(1);
  });

  it('поезда нет: один зелёный; первый по очереди в поезд не годится; первый не свёлся', async () => {
    repo({ 1: {}, 2: {}, 3: { 'x.ts': 'ветка\n' } });
    const cases: Pull[][] = [
      [car(1), car(2, { checks: pending() })],
      [car(1, { labels: ['no-train'] }), car(2), car(3)],
      [
        car(3, {
          checks: checks(
            'success',
            new Date(Date.now() - 7_200_000).toISOString(),
          ),
        }),
        car(1),
        car(2),
      ],
    ];
    for (const list of cases) {
      setup(list);
      await queue();
      expect(created()).toBe(0);
      expect(autoMerge(false)).toEqual([]);
      expect(touched('PUT ', 'update-branch')[0]).toBe(list[0].n);
    }
  });

  it('в полёте чужой PR: он садится в поезд первым и не срывает его своим мержем; один отставший — ждёт без подтягивания', async () => {
    repo({ 1: {}, 2: {}, 9: {} });
    const flying = () => car(9, { behind: 0, checks: pending() });
    setup([flying(), car(1), car(2)]);
    const boarded = await queue();
    expect(boarded.out).toContain('Поезд #77 собран: #9, #1, #2');
    expect(autoMerge(false)).toEqual([9, 1, 2]);
    setup([flying(), car(1)]);
    const waited = await queue();
    expect(waited.out).toContain('#9 в полёте');
    expect(created()).toBe(0);
    expect(touched('PUT ', 'update-branch')).toEqual([]);
  });

  it('в полёте бот зависимостей: поезда нет, очередь ждёт его, стоянки нет', async () => {
    repo({ 1: {}, 2: {}, 9: {} });
    setup([
      car(9, { behind: 0, checks: pending(), login: 'dependabot[bot]' }),
      car(1),
      car(2),
    ]);
    const { out } = await queue();
    expect(out).toContain('#9 в полёте');
    expect(created()).toBe(0);
    expect(autoMerge(false)).toEqual([]);
    expect(writes.filter((w) => w.startsWith('DELETE /git/refs/'))).toEqual([]);
  });

  it('в полёте PR с правкой workflow — отдельный вагон: поезда нет, остальные на стоянке, ему auto-merge свой', async () => {
    repo({ 1: {}, 2: {}, 9: { '.github/workflows/w.yml': 'on: push\n' } });
    setup([
      car(9, {
        behind: 0,
        checks: pending(),
        auto: false,
        labels: ['train-wait'],
      }),
      car(1),
      car(2),
    ]);
    files = { 9: ['.github/workflows/w.yml', 'f9.ts'] };
    const { out } = await queue();
    expect(out).toContain('#9 едет отдельным вагоном');
    expect(out).toContain('#9 в полёте');
    expect(created()).toBe(0);
    expect(autoMerge(true)).toEqual([9]);
    expect(autoMerge(false)).toEqual([1, 2]);
    const parked = 'failure: Ждёт очередь мержа, руками не мержить';
    expect(pulls.map((p) => [p.n, wait(p)])).toEqual([
      [9, 'success: Поезд не ждёт'],
      [1, parked],
      [2, parked],
    ]);
  });

  it('PR-поезд не открылся: ветка убрана, auto-merge не тронут, очередь идёт обычным путём', async () => {
    repo({ 1: {}, 2: {} });
    setup([car(1), car(2)]);
    createStatus = 403;
    const { code, out } = await queue();
    expect(code).toBe(0);
    expect(out).toContain('PR-поезд не открылся: HTTP 403');
    expect(autoMerge(false)).toEqual([]);
    expect(
      writes.some((w) => w.startsWith('DELETE /git/refs/heads/merge-train/')),
    ).toBe(true);
    expect(touched('PUT ', 'update-branch')[0]).toBe(1);
  });

  it('auto-merge пассажира не снялся: поезд закрыт, ветка убрана, снятое возвращено', async () => {
    repo({ 1: {}, 2: {} });
    setup([car(1), car(2)]);
    gqlFail = 2;
    const { out } = await queue();
    expect(out).toContain(
      'auto-merge #2 не снят — пассажиры идут обычным путём',
    );
    expect(touched('PATCH /pulls/')).toEqual([77]);
    expect(autoMerge(true)).toEqual([1]);
    expect(out).not.toContain('собран');
  });

  it('--dry-run поезд не собирает и ничего не пишет', async () => {
    repo({ 1: {}, 2: {} });
    setup([car(1), car(2)]);
    const { out } = await queue({ ARGS: '--dry-run' });
    expect(out).toContain('dry-run: собрал бы поезд из #1, #2');
    expect(writes).toEqual([]);
  });
});

describe('поезд: в пути и на конечной', () => {
  it('в пути: очередь ждёт только поезд, никого не подтягивает, PR снаружи — на стоянке без auto-merge', async () => {
    const cars = [car(1), car(2)];
    const parked = car(5, { labels: ['train-wait'] });
    const waiting = car(7, { auto: false, labels: ['train-wait'] });
    setup([
      ...cars,
      train(cars),
      car(4),
      parked,
      car(6, { auto: false }),
      waiting,
    ]);
    const { out } = await queue();
    expect(out).toContain('#50 в полёте');
    // Стоянка видна очереди (её конфликт сводится, пока ждут поезд), без auto-merge — только она.
    expect(out).toContain('#7: отстаёт на 1');
    expect(out).not.toContain('#6: отстаёт');
    // Метка раньше снятия: без неё снятый auto-merge не вернулся бы.
    expect(writes.slice(0, 2)).toEqual([
      'POST /issues/4/labels {"labels":["train-wait"]}',
      expect.stringContaining('disablePullRequestAutoMerge'),
    ]);
    expect(autoMerge(false)).toEqual([4, 5]);
    expect(touched('POST /issues/')).toEqual([4]);
    expect(touched('PUT ')).toEqual([]);
    const rider = 'failure: Едет в поезде #50, мержит очередь';
    const parkedNow = 'failure: Ждёт поезд #50, руками не мержить';
    expect(pulls.map((p) => [p.n, wait(p)])).toEqual([
      [1, rider],
      [2, rider],
      [50, 'success: Поезд не ждёт'],
      [4, parkedNow],
      [5, parkedNow],
      // Без auto-merge и метки — тоже закрыт: ручной мерж снёс бы поезд.
      [6, parkedNow],
      [7, parkedNow],
    ]);
  });

  it('в пути: давно закрытый поезд, где ехал PR со стоянки, ему auto-merge не возвращает и не пишет', async () => {
    const cars = [car(1), car(2)];
    const parked = car(5, { auto: false, labels: ['train-wait'] });
    const old = train([parked], {
      n: 40,
      ref: 'merge-train/old',
      state: 'closed',
    });
    setup([...cars, train(cars), parked, old]);
    await queue();
    expect(autoMerge(true)).toEqual([]);
    expect(touched('POST /issues/')).toEqual([]);
  });

  it('поезда нет: стоянке возвращён auto-merge и снята метка, с do-not-merge — только метка, не вернулся — метка остаётся', async () => {
    setup([
      car(4, { auto: false, labels: ['train-wait'] }),
      car(5, { auto: false, labels: ['train-wait', 'do-not-merge'] }),
      car(6, { auto: false, labels: ['train-wait'] }),
    ]);
    gqlFail = 6;
    await queue();
    expect(autoMerge(true)).toEqual([4, 6]);
    expect(touched('DELETE /issues/', 'train-wait')).toEqual([4, 5]);
    expect(pulls.map(wait)).toEqual([
      'success: Поезд не ждёт',
      'failure: Стоп: do-not-merge или «не мержить» в описании',
      'failure: Ждёт очередь мержа, руками не мержить',
    ]);
  });

  it('поезда нет, со стоянки двое зелёных: auto-merge вернулся и снят поездом заново, метки нет', async () => {
    repo({ 1: {}, 2: {} });
    setup([car(1), car(2, { auto: false, labels: ['train-wait'] })]);
    const { out } = await queue();
    expect(out).toContain('Поезд #77 собран: #1, #2');
    expect(autoMerge(true)).toEqual([2]);
    expect(autoMerge(false)).toEqual([1, 2]);
    expect(touched('DELETE /issues/', 'train-wait')).toEqual([2]);
  });

  it('зелёный и свежий: squash с номерами и заголовками, пассажиры закрыты комментарием, ветки убраны, очередь зовёт себя', async () => {
    const cars = [car(1), car(2)];
    setup([...cars, train(cars, { checks: checks('success') })]);
    const { out } = await queue();
    expect(out).toContain('Поезд #50 смержен: #1, #2');
    const merge = writes.find((w) => w.startsWith('PUT /pulls/50/merge'))!;
    expect(JSON.parse(merge.slice(merge.indexOf('{')))).toEqual({
      merge_method: 'squash',
      commit_title: 'Поезд: #1 Дело 1; #2 Дело 2 (#50)',
      sha: 'sha-50',
    });
    expect(touched('POST /issues/', 'Смержено в составе поезда #50.')).toEqual([
      1, 2,
    ]);
    expect(touched('PATCH /pulls/')).toEqual([1, 2]);
    expect(
      writes.filter((w) => w.startsWith('DELETE /git/refs/heads/b-')).length,
    ).toBe(2);
    expect(
      writes.some((w) =>
        w.includes('/actions/workflows/merge-queue.yml/dispatches'),
      ),
    ).toBe(true);
    // Мерж от GITHUB_TOKEN push не порождает: CI на main для выкатки — dispatch.
    expect(
      writes.some((w) => w.includes('/actions/workflows/ci.yml/dispatches')),
    ).toBe(true);
  });

  it('поезд смержен без нас: пассажир с той же головой закрыт, с новыми коммитами — открыт и с auto-merge', async () => {
    const cars = [car(1), car(2)];
    const t = train(cars, { state: 'closed', merged: true });
    cars[1].sha = 'sha-2-new';
    setup([...cars, t]);
    await queue({ MERGE_TRAIN: '' });
    expect(touched('PATCH /pulls/')).toEqual([1]);
    expect(autoMerge(true)).toEqual([2]);
    expect(touched('POST /issues/', 'коммиты после неё не смержены')).toEqual([
      2,
    ]);
    // Повторный прогон: auto-merge уже возвращён — второго комментария нет.
    writes = [];
    await queue({ MERGE_TRAIN: '' });
    expect(touched('POST /issues/')).toEqual([]);
  });

  it('поезд закрыт руками или прогон оборвался: пассажирам без auto-merge он возвращён, с do-not-merge — нет', async () => {
    const cars = [car(1), car(2), car(3, { labels: ['do-not-merge'] })];
    setup([...cars, train(cars, { state: 'closed' })]);
    await queue();
    expect(autoMerge(true)).toEqual([1, 2]);
    expect(touched('PATCH /pulls/')).toEqual([]);
    expect(touched('POST /issues/', 'PR не вошёл')).toEqual([1, 2]);
  });

  it('красный, виновный назван аннотацией: он выходит с меткой и auto-merge, остальные едут новым поездом', async () => {
    repo({ 1: {}, 2: {}, 3: {} });
    const cars = [car(1), car(2), car(3)];
    setup([...cars, train(cars, { checks: red() })]);
    files = { 1: ['f1.ts'], 2: ['f2.ts'], 3: ['f3.ts'] };
    notes = { 9001: [{ path: '.github' }, { path: 'f2.ts' }] };
    const { out } = await queue();
    expect(out).toContain('Поезд #50 распущен: CI красный');
    expect(touched('PATCH /pulls/')).toEqual([50]);
    expect(autoMerge(true)).toEqual([2]);
    expect(touched('POST /issues/', '"labels":["no-train"]')).toEqual([2]);
    expect(touched('POST /issues/', 'Поезд #50 красный (backend)')).toEqual([
      2,
    ]);
    expect(pulls.find((p) => p.n === 77)!.body).toContain(
      mark(cars[0], cars[2]),
    );
    expect(autoMerge(false)).toEqual([]);
  });

  it('красный без названного виновного: состав делится, красная пара распускается целиком — оба раза без метки', async () => {
    repo({ 1: {}, 2: {}, 3: {}, 4: {} });
    const cars = [car(1), car(2), car(3), car(4)];
    setup([...cars, train(cars, { checks: red() })]);
    await queue();
    expect(autoMerge(true)).toEqual([3, 4]);
    expect(touched('POST /issues/', 'no-train')).toEqual([]);
    expect(pulls.find((p) => p.n === 77)!.body).toContain(
      mark(cars[0], cars[1]),
    );

    const pair = [car(1), car(2)];
    setup([...pair, train(pair, { checks: red() })]);
    await queue();
    expect(created()).toBe(0);
    expect(autoMerge(true)).toEqual([1, 2]);
    expect(touched('POST /issues/', 'no-train')).toEqual([]);
  });

  it('main ушёл или пассажир изменился: поезд пересобран без выпавшего, тому вернули auto-merge', async () => {
    repo({ 1: {}, 2: {}, 3: {} });
    const cars = [car(1), car(2), car(3)];
    const t = train(cars);
    cars[2].sha = 'sha-3-new';
    cars[2].checks = pending();
    setup([...cars, t]);
    const { out } = await queue();
    expect(out).toContain('Поезд #50 распущен: изменился пассажир #3');
    expect(autoMerge(true)).toEqual([3]);
    expect(pulls.find((p) => p.n === 77)!.body).toContain(
      mark(cars[0], cars[1]),
    );

    // main ушёл: прогоны старого поезда отменены, а PR «в полёте» едет в новом.
    const same = [car(1), car(2)];
    const air = car(3, { behind: 0, checks: pending() });
    setup([...same, train(same, { behind: 1 }), air]);
    runs = {
      'sha-50': [
        { id: 501, status: 'in_progress' },
        { id: 502, status: 'completed' },
      ],
    };
    await queue();
    expect(touched('PATCH /pulls/')).toEqual([50]);
    expect(pulls.find((p) => p.n === 77)!.body).toContain(mark(air, ...same));
    expect(autoMerge(true)).toEqual([]);
    expect(autoMerge(false)).toEqual([3]);
    expect(writes.filter((w) => w.includes('/cancel'))).toEqual([
      'POST /actions/runs/501/cancel',
    ]);
  });

  it('мерж мимо поезда: в тот же поезд влит main, CI и бейслайны заново; не влился — пересборка', async () => {
    const cars = [car(1), car(2)];
    setup([...cars, train(cars, { behind: 1 }), car(4)]);
    updateOk = new Set([50]);
    runs = { 'sha-50': [{ id: 501, status: 'in_progress' }] };
    const { out } = await queue();
    expect(out).toContain('Поезд #50 перезапущен: main ушёл вперёд');
    expect(touched('PUT ', 'update-branch')).toEqual([50]);
    expect(touched('PATCH /pulls/')).toEqual([]);
    expect(created()).toBe(0);
    expect(touched('POST /issues/', 'перезапущен')).toEqual([50]);
    expect(writes).toContain('POST /actions/runs/501/cancel');
    expect(readFileSync(join(tmp, 'output'), 'utf8')).toContain(
      'train_pr=50\ntrain_ref=merge-train/t',
    );
    expect(autoMerge(true)).toEqual([]);
    expect(autoMerge(false)).toEqual([4]);
    // Контроль: update-branch отказал — прежний путь, поезд распущен и собран заново.
    repo({ 1: {}, 2: {} });
    const again = [car(1), car(2)];
    setup([...again, train(again, { behind: 1 })]);
    const { out: rebuilt } = await queue();
    expect(rebuilt).toContain('свежий main не влился (update-branch HTTP 422)');
    expect(touched('PATCH /pulls/')).toEqual([50]);
    expect(created()).toBe(1);
  });

  it('no-train первым зелёным в ожидании: распущенный поезд не пересобран, PR подтянут один, остальные на стоянке', async () => {
    repo({ 1: {}, 2: {}, 3: {}, 8: {} });
    const old = new Date(Date.now() - 7_200_000).toISOString();
    const cars = [car(1), car(2), car(3)];
    const solo = car(8, {
      labels: ['no-train'],
      checks: checks('success', old),
    });
    setup([...cars, train(cars, { checks: red() }), solo]);
    files = { 1: ['f1.ts'], 2: ['f2.ts'], 3: ['f3.ts'] };
    notes = { 9001: [{ path: 'f2.ts' }] };
    updateOk = new Set([8]);
    const { out } = await queue();
    expect(out).toContain(
      '#8 первый в очереди и едет один — поезд не пересобран',
    );
    expect(created()).toBe(0);
    expect(touched('PUT ', 'update-branch')).toEqual([8]);
    expect(out).toContain('#8 едет отдельным вагоном');
    expect(autoMerge(true)).toEqual([2, 1, 3]);
    // Следующий прогон: он в полёте — вышедшие из поезда ждут на стоянке.
    pulls.find((p) => p.n === 8)!.checks = pending();
    writes = [];
    const { out: held } = await queue();
    expect(held).toContain('#8 в полёте');
    expect(autoMerge(false)).toEqual([1, 2, 3]);
    // Контроль: no-train позеленел позже пассажиров — поезд собран заново без него.
    const later = [car(1), car(2), car(3)];
    setup([
      ...later,
      train(later, { checks: red() }),
      car(8, {
        labels: ['no-train'],
        checks: checks('success', new Date().toISOString()),
      }),
    ]);
    files = { 1: ['f1.ts'], 2: ['f2.ts'], 3: ['f3.ts'] };
    notes = { 9001: [{ path: 'f2.ts' }] };
    const { out: next } = await queue();
    expect(next).not.toContain('едет один');
    expect(pulls.find((p) => p.n === 77)!.body).toContain(
      mark(later[0], later[2]),
    );
  });

  /** В ветку b-N пассажира влит свежий main (как делают рабочие сессии); `extra` — ещё и свой коммит сверху. */
  const mergeMain = (c: Pull, extra?: Record<string, string>) => {
    const seed = join(tmp, 'seed');
    git(seed, 'checkout', '-q', c.ref);
    git(seed, 'merge', '-q', '--no-ff', '-m', 'Merge origin/main', 'main');
    for (const [name, text] of Object.entries(extra ?? {}))
      writeFileSync(join(seed, name), text);
    if (extra) git(seed, 'commit', '-q', '-am', 'правка в пути');
    git(seed, 'push', '-q', 'origin', c.ref);
    Object.assign(c, {
      sha: git(seed, 'rev-parse', 'HEAD'),
      behind: 0,
      checks: pending(),
    });
  };

  it('в пассажира влили main: груз прежний — поезд едет дальше, на конечной пассажир закрыт', async () => {
    repo({ 1: {}, 2: {} });
    const cars = [car(1), car(2)];
    const t = train(cars);
    mergeMain(cars[1]);
    setup([...cars, t]);
    const ride = await queue();
    expect(ride.out).toContain('#2: в ветку влит main, груз прежний');
    expect(ride.out).toContain('#50 в полёте');
    expect(writes).toEqual([]);

    t.checks = checks('success');
    const { out } = await queue();
    expect(out).toContain('Поезд #50 смержен: #1, #2');
    expect(touched('POST /issues/', 'Смержено в составе поезда #50.')).toEqual([
      1, 2,
    ]);
    expect(touched('PATCH /pulls/')).toEqual([1, 2]);
    expect(autoMerge(true)).toEqual([]);
  });

  it('в пассажира влили main и дописали коммит: поезд распущен, смерженный без нас — пассажир не закрыт', async () => {
    repo({ 1: {}, 2: {} });
    const cars = [car(1), car(2)];
    const t = train(cars);
    mergeMain(cars[1], { 'f2.ts': 'новое\n' });
    setup([...cars, t]);
    const { out } = await queue();
    expect(out).toContain('Поезд #50 распущен: изменился пассажир #2');
    expect(touched('PATCH /pulls/')).toEqual([50]);
    expect(autoMerge(true)).toEqual([2, 1]);

    cars[1].auto = false;
    setup([...cars, { ...t, state: 'closed', merged: true }]);
    await queue({ MERGE_TRAIN: '' });
    expect(touched('PATCH /pulls/')).toEqual([1]);
    expect(touched('POST /issues/', 'коммиты после неё не смержены')).toEqual([
      2,
    ]);
  });

  it('поезда выключили или поезд застрял: распущен, всем пассажирам вернули auto-merge', async () => {
    const stale = new Date(Date.now() - 4 * 3_600_000).toISOString();
    for (const [env, more, why] of [
      [{ MERGE_TRAIN: '' }, {}, 'поезда выключены'],
      [{}, { created: stale }, 'не доехал за три часа'],
    ] as const) {
      const cars = [car(1), car(2)];
      setup([...cars, train(cars, more)]);
      const { out } = await queue(env);
      expect(out).toContain(`Поезд #50 распущен: ${why}`);
      expect(autoMerge(true)).toEqual([1, 2]);
      expect(created()).toBe(0);
      expect(
        writes.some((w) => w === 'DELETE /git/refs/heads/merge-train/t'),
      ).toBe(true);
    }
  });
});

/** Прогон CI на голове поезда: чужой актёр, не бот очереди. */
const ci = (more: Json = {}): Json => ({
  id: 801,
  path: CI,
  event: 'pull_request',
  status: 'completed',
  conclusion: 'success',
  head_repository: { full_name: REPO },
  triggering_actor: { login: 'gregoryKot' },
  ...more,
});

describe('поезд: будильник (merge-train-wake.mjs)', () => {
  const wake = (ms = '2000') =>
    run('merge-train-wake.mjs', { WAKE_POLL_MS: '0', WAKE_MAX_MS: ms });

  it('в пути с прогоном на одобрении от любого актёра: одобрен очередью, будильник запущен один раз', async () => {
    const cars = [car(1), car(2)];
    setup([...cars, train(cars)]);
    runs['sha-50'] = [ci({ conclusion: 'action_required' })];
    wakeLive = 0;
    const { out } = await queue();
    expect(out).toContain('одобрено прогонов CI — 1');
    expect(
      writes.some((w) => w.startsWith('POST /actions/runs/801/approve')),
    ).toBe(true);
    const wakes = () =>
      writes.filter((w) => w.includes('merge-train-wake.yml/dispatches'));
    expect(wakes()).toHaveLength(1);

    setup([...cars, train(cars)]);
    await queue();
    expect(wakes()).toHaveLength(0);
  });

  it('CI поезда закончился: будильник запускает очередь', async () => {
    const cars = [car(1), car(2)];
    setup([...cars, train(cars)]);
    runs['sha-50'] = [ci()];
    const { code, out } = await wake();
    expect(code).toBe(0);
    expect(out).toContain('CI закончился — очередь запущена');
    expect(writes.some((w) => w.includes('merge-queue.yml/dispatches'))).toBe(
      true,
    );
  });

  it('CI идёт или ждёт одобрения: очередь не будят, одобрение дано; поезда нет — выход', async () => {
    const cars = [car(1), car(2)];
    for (const run1 of [
      ci({ status: 'in_progress', conclusion: null }),
      ci({ conclusion: 'action_required' }),
    ]) {
      setup([...cars, train(cars)]);
      runs['sha-50'] = [run1];
      const { out } = await wake('300');
      expect(out).toContain('CI поезда не закончился');
      expect(writes.some((w) => w.includes('merge-queue.yml/dispatches'))).toBe(
        false,
      );
    }
    expect(
      writes.some((w) => w.startsWith('POST /actions/runs/801/approve')),
    ).toBe(true);

    setup([car(1)]);
    expect((await wake()).out).toContain('Поезда нет');
  });
});

describe('поезд: отправление (merge-train-depart.mjs)', () => {
  const diff = (extra: Record<string, number>) => {
    const work = join(tmp, 'seed');
    git(work, 'checkout', '-q', 'b-1');
    writeFileSync(join(work, SIZES), sizes(extra));
    writeFileSync(join(work, 'y.ts'), 'взлом\n');
    const patch = execFileSync('git', ['diff'], { cwd: work });
    git(work, 'checkout', '-q', '--', '.');
    return patch.toString('base64');
  };
  const depart = (patch: string, at = 'b-1') => {
    setup([
      {
        n: 50,
        ref: 'b-1',
        sha: git(origin, 'rev-parse', at),
        login: BOT,
        behind: 0,
        checks: [],
      },
    ]);
    pulls[0].ref = 'merge-train/t';
    git(origin, 'branch', '-f', 'merge-train/t', at);
    return run('merge-train-depart.mjs', {
      TRAIN_PR: '50',
      TRAIN_PATCH: patch,
    });
  };

  it('патч бейслайна закоммичен в ветку поезда, чужой файл из патча не взят', async () => {
    repo({ 1: {} });
    const patch = diff({ 'f1.ts': 7 });
    // Голова поезда — слияние пассажира #1: рост его ключа подписан его номером.
    const seed = join(tmp, 'seed');
    git(seed, 'checkout', '-q', '-b', 'tt', 'b-1~1');
    git(seed, 'merge', '-q', '--no-ff', '-m', 'Поезд: #1', 'b-1');
    git(seed, 'push', '-q', 'origin', 'tt');
    const { code, out } = await depart(patch, 'tt');
    expect(code).toBe(0);
    expect(out).toContain('поезд отправлен');
    expect(JSON.parse(show('merge-train/t', SIZES))['f1.ts']).toBe(7);
    expect(show('merge-train/t', 'y.ts')).toBe('y');
    expect(git(origin, 'log', '-1', '--format=%s', 'merge-train/t')).toBe(
      'Поезд: бейслайны пересчитаны на сведённом дереве',
    );
    // Рост бейслайна — строкой в описании поезда (правило №15).
    const note = writes.find((w) => w.startsWith('PATCH /pulls/50 '))!;
    const body = (JSON.parse(note.slice('PATCH /pulls/50 '.length)) as Json)
      .body as string;
    expect(body).toContain('### Бейслайны');
    expect(body).toContain(
      `- \`${SIZES}\`: вырос на 6 (записей: +0, −0); выросло: \`f1.ts\` +6 (#1)`,
    );
    // Новая голова поезда без статуса стояла бы перед ruleset «Expected».
    expect(wait(git(origin, 'rev-parse', 'merge-train/t'))).toBe(
      'success: Поезд — мержит очередь',
    );
  });

  it('патч, после которого бейслайн — не счётчики, в ветку не пишется; пустой патч — поезд уходит как есть', async () => {
    repo({ 1: {} });
    const before = git(origin, 'rev-parse', 'b-1');
    const bad = await depart(diff({ 'f1.ts': -1 }));
    expect(bad.out).toContain(
      'бейслайны не пересчитаны (патч портит scripts/file-size-baseline.json)',
    );
    expect(git(origin, 'rev-parse', 'merge-train/t')).toBe(before);
    const none = await depart('');
    expect(none.out).toContain('бейслайны без изменений');
    expect(none.code).toBe(0);
    expect(writes.some((w) => w.startsWith('PATCH /pulls/50 '))).toBe(false);
  });

  it('блок «Бейслайны»: рост и уменьшение с пассажиром, без изменений — блока нет, прежний блок заменяется', () => {
    const ledger = <T>(name: string, ...args: unknown[]): T =>
      JSON.parse(
        importExport(
          'merge-train-ledger.mjs',
          name,
          `(fn) => fn(...${JSON.stringify(args)}) ?? null`,
        ),
      ) as T;
    expect(
      ledger('baselineLine', 'b.json', '{"x":1,"y":5}', '{"x":3,"z":2}', {
        x: [1],
      }),
    ).toBe(
      '- `b.json`: уменьшился на 1 (записей: +1, −1); выросло: `x` +2 (#1), `z` +2; уменьшилось: `y` −5',
    );
    expect(ledger('baselineLine', 'b.json', '{"x":1}', '{"x":1}')).toBeNull();
    const body = 'Поезд\n\n- #1 a\n\n<!-- merge-train: 1@s -->';
    const once = ledger<string>('withLedger', body, ['- l1']);
    expect(once).toMatch(
      /### Бейслайны\n.*\n- l1\n\n<!-- merge-train: 1@s -->$/,
    );
    expect(ledger('withLedger', once, ['- l2'])).toBe(
      ledger('withLedger', body, ['- l2']),
    );
    expect(ledger('withLedger', once, [])).toBe(body);
  });
});

describe('поезд: правила', () => {
  it('зелёный свежий поезд мержится даже за TTL; красный, отставший или чужой — распускается', () => {
    const old = Date.now() - 4 * 3_600_000;
    const green = { created: old, behind: 0, checks: { state: 'green' } };
    const prs = [{ number: 1, sha: 's1' }];
    const cars = [{ number: 1, sha: 's1' }];
    const verdict = (t: object, c = cars) =>
      rule<{ act: string; why?: string }>(
        'trainVerdict',
        t,
        c,
        prs,
        Date.now(),
        true,
      );
    expect(verdict(green).act).toBe('merge');
    expect(verdict({ ...green, checks: { state: 'pending' } })).toMatchObject({
      act: 'dissolve',
      why: 'не доехал за три часа',
    });
    expect(verdict({ ...green, behind: 2 }).act).toBe('dissolve');
    expect(verdict(green, [{ number: 1, sha: 'старая' }]).act).toBe('dissolve');
  });

  const cars = [1, 2, 3, 4, 5].map((n) => ({
    number: n,
    sha: `s${n}`,
    title: `Дело ${n}`,
  }));

  it('движок очереди и отправление исполняют модули поезда, а не их копии', () => {
    const src = (f: string) => readFileSync(join(ROOT, 'scripts', f), 'utf8');
    for (const [file, dep] of [
      ['merge-queue.mjs', 'merge-queue-steps.mjs'],
      ['merge-queue.mjs', 'merge-train.mjs'],
      ['merge-train.mjs', 'merge-train-api.mjs'],
      ['merge-train.mjs', 'merge-train-build.mjs'],
      ['merge-train.mjs', 'merge-train-cargo.mjs'],
      ['merge-train.mjs', 'merge-train-park.mjs'],
      ['merge-train.mjs', 'merge-train-proof.mjs'],
      ['merge-train.mjs', 'merge-train-stops.mjs'],
      ['merge-train.mjs', 'merge-train-restart.mjs'],
      ['merge-train-build.mjs', 'merge-queue-git.mjs'],
      ['merge-train-depart.mjs', 'merge-train-build.mjs'],
    ])
      expect(src(file)).toContain(`from './${dep}'`);
  });

  it('заголовок squash: с заголовками, пока влезает в 120 знаков, иначе одни номера', () => {
    expect(rule('squashTitle', cars.slice(0, 2), 9)).toBe(
      'Поезд: #1 Дело 1; #2 Дело 2 (#9)',
    );
    const long = cars.map((c) => ({
      ...c,
      title: 'Очень длинный заголовок пассажира поезда',
    }));
    expect(rule('squashTitle', long, 9)).toBe('Поезд: #1, #2, #3, #4, #5 (#9)');
  });

  it('состав читается из тела, которое пишет сам модуль; тело без строки состава — пусто', () => {
    const body = rule<string>('trainBody', cars.slice(0, 2));
    expect(rule('carsOf', body)).toEqual([
      { number: 1, sha: 's1' },
      { number: 2, sha: 's2' },
    ]);
    expect(rule('carsOf', 'просто PR')).toEqual([]);
  });

  it('пассажиров не больше пяти; бот зависимостей, PR с конфликтом и с правкой workflow в поезд не идут', () => {
    const green = { state: 'green' };
    const many = [1, 2, 3, 4, 5, 6, 7].map((number) => ({
      number,
      checks: green,
    }));
    expect(rule<unknown[]>('pickCars', many).length).toBe(5);
    const mixed = [
      { number: 1, checks: green, flagged: true },
      { number: 2, checks: green },
      { number: 3, checks: green, author: 'dependabot[bot]' },
      { number: 4, checks: green },
      { number: 5, checks: green, workflows: true },
    ];
    expect(
      rule<{ number: number }[]>('pickCars', mixed).map((p) => p.number),
    ).toEqual([2, 4]);
    // Первый зелёный с правкой workflow: поезда нет — его подтягивают одного, иначе обгоняли бы.
    expect(rule('pickCars', [mixed[4], mixed[1], mixed[3]])).toEqual([]);
  });
});
