// Тест гейта check-issue-card-pr.mjs «одна карточка issue — один открытый PR».
// Шов — настоящий процесс против локального GitHub API: оба исхода, поезд, сбой сети.
import { spawn } from 'child_process';
import { mkdtempSync, writeFileSync } from 'fs';
import { createServer, Server } from 'http';
import { AddressInfo } from 'net';
import { tmpdir } from 'os';
import { join } from 'path';

type Pull = { number: number; ref: string; body: string | null };

const SCRIPT = join(process.cwd(), 'scripts', 'check-issue-card-pr.mjs');

function api(pulls: Pull[], status: number): Promise<Server> {
  const server = createServer((_req, res) => {
    res.writeHead(status, { 'content-type': 'application/json' });
    res.end(
      JSON.stringify(
        pulls.map((p) => ({
          number: p.number,
          body: p.body,
          head: { ref: p.ref },
        })),
      ),
    );
  });
  return new Promise((ok) => server.listen(0, '127.0.0.1', () => ok(server)));
}

async function gate(
  pulls: Pull[],
  self: number,
  status = 200,
  eventBody?: string,
) {
  const server = await api(pulls, status);
  const event = join(mkdtempSync(join(tmpdir(), 'card-pr-')), 'event.json');
  const pr = pulls.find((p) => p.number === self)!;
  writeFileSync(
    event,
    JSON.stringify({
      pull_request: {
        number: self,
        body: eventBody ?? pr.body,
        head: { ref: pr.ref },
      },
    }),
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

describe('check-issue-card-pr: одна карточка — один открытый PR', () => {
  it('та же карточка при открытом старшем PR — красный с номером старшего', async () => {
    const r = await gate(
      [
        { number: 10, ref: 'claude/a', body: 'Шаг П2.\n\nКарточка: #1840 П2' },
        {
          number: 12,
          ref: 'claude/b',
          body: 'Карточка: #1840 п2, второй заход',
        },
      ],
      12,
    );
    expect(r.code).toBe(1);
    expect(r.out).toMatch(/#1840 П2 уже в открытом PR #10/);
  });

  it('свежее описание из API важнее события: строку дописали после пуша — красный', async () => {
    const pulls = [
      { number: 10, ref: 'claude/a', body: 'Карточка: #1840 П5' },
      { number: 12, ref: 'claude/b', body: 'Карточка: #1840 П5' },
    ];
    expect((await gate(pulls, 12, 200, 'без карточки')).code).toBe(1);
  });

  it('другая карточка, другой issue, старший PR сам и PR без строки — зелёный', async () => {
    const pulls = [
      { number: 10, ref: 'claude/a', body: 'Карточка: #1840 П2' },
      { number: 12, ref: 'claude/b', body: 'Карточка: #1840 П3' },
      { number: 13, ref: 'claude/c', body: 'Карточка: #1900 П2' },
      { number: 14, ref: 'claude/d', body: null },
      { number: 15, ref: 'claude/e', body: 'Карточка: #1840 П2' },
    ];
    for (const n of [12, 13, 14]) expect((await gate(pulls, n)).code).toBe(0);
    expect((await gate(pulls.slice(0, 1).concat(pulls[4]), 10)).code).toBe(0);
  });

  it('поезд очереди не проверяется, сбой API — предупреждение, не красный', async () => {
    const pulls = [
      { number: 10, ref: 'claude/a', body: 'Карточка: #1840 П2' },
      { number: 20, ref: 'merge-train/x', body: 'Карточка: #1840 П2' },
      { number: 21, ref: 'claude/b', body: 'Карточка: #1840 П2' },
    ];
    expect((await gate(pulls, 20)).code).toBe(0);
    const down = await gate(pulls, 21, 500);
    expect(down.code).toBe(0);
    expect(down.out).toMatch(/::warning::/);
  });
});
