// deploy/migrate-backup-lock.mjs: копию перед миграцией снимает один инстанс.
// jest ESM не грузит — зовём настоящий модуль отдельным node (как migrate-guard.spec.ts).
import { execFileSync } from 'child_process';
import { join } from 'path';

const LOCK = JSON.stringify(
  join(__dirname, '..', '..', 'deploy', 'migrate-backup-lock.mjs'),
);

function node(src: string): any {
  const out = execFileSync(process.execPath, [
    '--input-type=module',
    '-e',
    src,
  ]);
  return JSON.parse(out.toString());
}

/** Поддельный psql: отвечает `answer` на запрос лока (null — молча закрывается). */
const acquire = (answer: string | null, wait = false) =>
  node(`import { EventEmitter } from 'node:events';
import { acquireBackupLock } from ${LOCK};
const seen = { sql: '', ended: false };
const spawn = (cmd, args, opts) => {
  const child = new EventEmitter();
  child.stdout = new EventEmitter();
  child.kill = () => {};
  child.stdin = Object.assign(new EventEmitter(), {
    write(s) { seen.sql += s; setImmediate(() => ${answer === null ? "child.emit('close', 0)" : `child.stdout.emit('data', ${JSON.stringify(answer + '\n')})`}); },
    end() { seen.ended = true; },
  });
  return child;
};
const lock = await acquireBackupLock({ env: { DATABASE_URL: 'postgresql://u:p@h/db' }, spawn, wait: ${wait} });
const endedBefore = seen.ended;
lock.release();
process.stdout.write(JSON.stringify({ state: lock.state, endedBefore, ended: seen.ended, sql: seen.sql }));`);

describe('acquireBackupLock', () => {
  it('t → лок взят, сессия держится до release()', () => {
    const r = acquire('t');
    expect(r).toMatchObject({ state: 'held', endedBefore: false, ended: true });
    expect(r.sql).toMatch(/pg_try_advisory_lock\(\d+\)/);
    expect(r.sql).not.toMatch(/72707369/); // ключ Prisma migrate
  });
  it('f → лок у другого инстанса, сессия закрыта сразу', () => {
    expect(acquire('f')).toMatchObject({ state: 'busy', endedBefore: true });
  });
  it('wait → блокирующий pg_advisory_lock, держится до release()', () => {
    const r = acquire('t', true);
    expect(r).toMatchObject({ state: 'held', endedBefore: false });
    expect(r.sql).toMatch(/[^_]pg_advisory_lock\(\d+\)/);
  });
  it('psql закрылся без ответа → unknown', () => {
    expect(acquire(null)).toMatchObject({ state: 'unknown' });
  });
  it('DATABASE_URL не разбирается → unknown, не бросает', () => {
    const r = node(`import { acquireBackupLock } from ${LOCK};
const lock = await acquireBackupLock({ env: { DATABASE_URL: 'x' } });
process.stdout.write(JSON.stringify({ state: lock.state }));`);
    expect(r).toEqual({ state: 'unknown' });
  });
});

describe('runLockedBackup', () => {
  const run = (state: string, ok = true, destructive = false) =>
    node(`import { runLockedBackup } from ${LOCK};
let backups = 0; let released = 0; const logs = [];
const r = await runLockedBackup({
  env: {}, timeoutMs: 1, destructive: ${destructive}, log: (m) => logs.push(m),
  acquireLock: async ({ wait }) => ({ state: wait ? 'held' : ${JSON.stringify(state)}, release: () => released++ }),
  runBackup: async () => { backups++; return ${ok ? "{ ok: true, okLine: 'ok' }" : "{ ok: false, reason: 'нет' }"}; },
});
process.stdout.write(JSON.stringify({ r, backups, released, logs: logs.length }));`);

  it('лок взят → копия снимается, лок отпущен', () => {
    expect(run('held')).toEqual({ r: 'ok', backups: 1, released: 1, logs: 1 });
    expect(run('held', false)).toMatchObject({
      r: 'fail',
      backups: 1,
      released: 1,
    });
  });
  it('лок занят → своя копия пропущена с логом', () => {
    expect(run('busy')).toEqual({
      r: 'peer',
      backups: 0,
      released: 1,
      logs: 1,
    });
  });
  it('лок занят, миграция разрушающая → ждёт лок и снимает свою', () => {
    expect(run('busy', true, true)).toEqual({
      r: 'ok',
      backups: 1,
      released: 1,
      logs: 2,
    });
  });
  it('лок не узнали → копия как раньше', () => {
    expect(run('unknown')).toMatchObject({ r: 'ok', backups: 1, released: 1 });
  });
});
