// Тест стопа мержа (merge-hold.mjs, статус merge-train/wait) и гейта
// check-book-pr-topic.mjs «одна книга — один открытый PR». Шов гейта — настоящий
// процесс против локального GitHub API: оба исхода, поезд, сбой сети.
import { spawn } from 'child_process';
import { mkdtempSync, writeFileSync } from 'fs';
import { createServer, IncomingMessage, Server, ServerResponse } from 'http';
import { AddressInfo } from 'net';
import { tmpdir } from 'os';
import { join } from 'path';
import { importExport } from './pattern-loader';

type Pull = {
  number: number;
  labels?: { name: string }[];
  body?: string | null;
};

const holds = (p: Pull): boolean =>
  JSON.parse(
    importExport(
      'merge-hold.mjs',
      'holdsMerge',
      `(f) => f(${JSON.stringify(p)})`,
    ),
  ) as boolean;

describe('стоп мержа: метка do-not-merge или «не мержить» в описании', () => {
  it.each([
    [{ labels: [{ name: 'do-not-merge' }], body: '' }, true],
    [{ body: 'Черновик книги. Не мержить до решения владельца.' }, true],
    [{ body: 'не мержить' }, true],
  ])('держит: %j', (p, want) => expect(holds({ number: 1, ...p })).toBe(want));

  it.each([
    [{ labels: [{ name: 'big-pr' }], body: 'Обычный PR' }],
    [{ body: 'Правило: метка или «не мержить» в описании — стоп.' }],
    [{ body: 'фраза `не мержить` в коде' }],
    [{ body: null }],
  ])('не держит: %j', (p) => expect(holds({ number: 1, ...p })).toBe(false));

  it('очередь не берёт PR с фразой, статус merge-train/wait у него красный, у соседа — зелёный', () => {
    const pr = (n: number, body: string) => ({
      number: n,
      body,
      draft: false,
      auto_merge: {},
      labels: [],
      base: { ref: 'main' },
      head: { ref: `b-${n}`, sha: `s${n}`, repo: { full_name: 'o/r' } },
    });
    const open = [pr(1, 'не мержить, ждёт владельца'), pr(2, 'готово')];
    const queued = JSON.parse(
      importExport(
        'merge-queue-plan.mjs',
        'queuedPulls',
        `(f) => f(${JSON.stringify(open)}, 'o/r').map((p) => p.number)`,
      ),
    ) as number[];
    expect(queued).toEqual([2]);
    const states = JSON.parse(
      importExport(
        'merge-train-park.mjs',
        'waitState',
        `(f) => f(${JSON.stringify(open)}).map((x) => x.state)`,
      ),
    ) as string[];
    expect(states).toEqual(['failure', 'success']);
  });
});

const SCRIPT = join(process.cwd(), 'scripts', 'check-book-pr-topic.mjs');
const map = (f: string) => `docs/guide-sources/${f}.md`;

function api(
  pulls: { number: number; ref: string; files: string[] }[],
  status = 200,
): Promise<Server> {
  const server = createServer((req: IncomingMessage, res: ServerResponse) => {
    const url = req.url ?? '';
    const files = /\/pulls\/(\d+)\/files/.exec(url);
    let body: unknown = pulls.map((p) => ({
      number: p.number,
      head: { ref: p.ref },
    }));
    if (files)
      body = (
        pulls.find((p) => p.number === Number(files[1]))?.files ?? []
      ).map((filename) => ({ filename }));
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(JSON.stringify(body));
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

async function gate(
  pulls: { number: number; ref: string; files: string[] }[],
  self: number,
  status = 200,
) {
  const server = await api(pulls, status);
  const dir = mkdtempSync(join(tmpdir(), 'book-pr-'));
  const event = join(dir, 'event.json');
  const pr = pulls.find((p) => p.number === self)!;
  writeFileSync(
    event,
    JSON.stringify({ pull_request: { number: self, head: { ref: pr.ref } } }),
  );
  const { port } = server.address() as AddressInfo;
  const env = {
    ...process.env,
    GITHUB_EVENT_PATH: event,
    GITHUB_API_URL: `http://127.0.0.1:${port}`,
    GITHUB_REPOSITORY: 'o/r',
    GITHUB_TOKEN: '',
  };
  try {
    return await new Promise<{ code: number | null; out: string }>((ok) => {
      const child = spawn(process.execPath, [SCRIPT], { env });
      let out = '';
      child.stdout.on('data', (d) => (out += d));
      child.stderr.on('data', (d) => (out += d));
      child.on('close', (code) => ok({ code, out }));
    });
  } finally {
    server.close();
  }
}

describe('check-book-pr-topic: одна книга — один открытый PR', () => {
  it('вторая пачка той же книги при открытом первом PR — красный с номером старшего', async () => {
    const r = await gate(
      [
        {
          number: 10,
          ref: 'claude/kellogg-1',
          files: [map('Келлогг'), 'webapp/a.ts'],
        },
        { number: 12, ref: 'claude/kellogg-2', files: [map('Келлогг')] },
      ],
      12,
    );
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/Келлогг уже в открытом PR #10/);
  });

  it('другая книга, старший PR сам, README папки и PR без карт — зелёный', async () => {
    const pulls = [
      { number: 10, ref: 'claude/a', files: [map('Келлогг'), map('README')] },
      { number: 12, ref: 'claude/b', files: [map('Бехари'), map('README')] },
      { number: 13, ref: 'claude/c', files: ['src/x.ts'] },
    ];
    expect((await gate(pulls, 12)).code).toBe(0);
    expect(
      (
        await gate(
          [...pulls, { number: 14, ref: 'claude/d', files: [map('Келлогг')] }],
          10,
        )
      ).code,
    ).toBe(0);
    expect((await gate(pulls, 13)).code).toBe(0);
  });

  it('поезд очереди не проверяется, сбой API — предупреждение, не красный', async () => {
    const pulls = [
      { number: 10, ref: 'claude/a', files: [map('Келлогг')] },
      { number: 20, ref: 'merge-train/x', files: [map('Келлогг')] },
    ];
    expect((await gate(pulls, 20)).code).toBe(0);
    const down = await gate(
      [...pulls, { number: 21, ref: 'claude/b', files: [map('Келлогг')] }],
      21,
      500,
    );
    expect(down.code).toBe(0);
    expect(down.out).toMatch(/::warning::/);
  });
});
