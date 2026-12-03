// deploy/migrate-guard.mjs + migrate-backup.mjs: бэкап перед migrate deploy.
// jest ESM не грузит — зовём настоящие модули отдельным node (как crash-window.spec.ts).
import { execFileSync } from 'child_process';
import { mkdirSync, mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';

const DEPLOY = join(__dirname, '..', '..', 'deploy');

function node(src: string): any {
  const out = execFileSync(process.execPath, [
    '--input-type=module',
    '-e',
    src,
  ]);
  return JSON.parse(out.toString());
}

const guard = (fn: string, arg: unknown) =>
  node(`import * as m from ${JSON.stringify(join(DEPLOY, 'migrate-guard.mjs'))};
process.stdout.write(JSON.stringify(m[${JSON.stringify(fn)}](...${JSON.stringify(arg)})));`);

describe('isDestructiveSql', () => {
  it.each([
    'ALTER TABLE "A" DROP COLUMN "x";',
    'DROP TABLE "A";',
    'ALTER TABLE "A" ALTER COLUMN "x" TYPE INTEGER;',
    'ALTER TABLE "A" ALTER COLUMN "x" SET DATA TYPE TEXT;',
    'TRUNCATE "A";',
    'delete from "A" where 1=1;',
  ])('разрушающая: %s', (sql) => {
    expect(guard('isDestructiveSql', [sql])).toBe(true);
  });

  it.each([
    'CREATE TABLE "A" (id INT);',
    'ALTER TABLE "A" ADD COLUMN "x" TEXT;',
    'CREATE INDEX "i" ON "A"("x");',
    '-- DROP TABLE "A";\nALTER TABLE "A" ADD COLUMN y INT;',
    'ALTER TABLE "A" ALTER COLUMN "x" SET NOT NULL;',
  ])('безопасная: %s', (sql) => {
    expect(guard('isDestructiveSql', [sql])).toBe(false);
  });
});

describe('decideMigrate', () => {
  const d = (destructive: boolean, backup: string, override = false) =>
    guard('decideMigrate', [{ destructive, backup, override }]);

  it('бэкап есть → миграция без предупреждения', () => {
    expect(d(true, 'ok')).toEqual({ action: 'migrate' });
  });
  it.each(['fail', 'unconfigured'])(
    '%s без разрушающих → миграция с предупреждением',
    (b) => {
      const r = d(false, b);
      expect(r.action).toBe('migrate');
      expect(r.warn).toBeTruthy();
    },
  );
  it.each(['fail', 'unconfigured'])('%s с разрушающей → парковка', (b) => {
    expect(d(true, b).action).toBe('park');
  });
  it('разрушающая без бэкапа, но с обходом → миграция', () => {
    expect(d(true, 'fail', true).action).toBe('migrate');
  });
});

describe('prepareMigrate', () => {
  const dir = mkdtempSync(join(tmpdir(), 'mig-'));
  for (const [name, sql] of [
    ['001_init', 'CREATE TABLE "A" (id INT);'],
    ['002_safe', 'ALTER TABLE "A" ADD COLUMN x INT;'],
    ['003_drop', 'ALTER TABLE "A" DROP COLUMN x;'],
  ]) {
    mkdirSync(join(dir, name));
    writeFileSync(join(dir, name, 'migration.sql'), sql);
  }
  const FULL = Object.fromEntries(
    [
      'BACKUP_S3_ENDPOINT',
      'BACKUP_S3_BUCKET',
      'BACKUP_S3_ACCESS_KEY_ID',
      'BACKUP_S3_SECRET_ACCESS_KEY',
      'BACKUP_ENCRYPTION_KEY',
      'DATABASE_URL',
    ].map((k) => [k, 'x']),
  );

  /** applied — имена из БД (null — psql не ответил), backup — результат скрипта. */
  const run = (
    applied: string[] | null,
    backupOk: boolean | null,
    env: Record<string, string>,
    lock = 'held',
  ) =>
    node(`import { prepareMigrate } from ${JSON.stringify(join(DEPLOY, 'migrate-backup.mjs'))};
let backups = 0; const notes = [];
const psql = async () => ${applied === null ? "({ code: 1, stdout: '', stderr: 'boom' })" : `({ code: 0, stdout: ${JSON.stringify(applied.join('\n'))}, stderr: '' })`};
const runBackup = async () => { backups++; return ${backupOk ? "{ ok: true, okLine: '[backup] ok f' }" : "{ ok: false, reason: 'нет' }"}; };
const acquireLock = async ({ wait }) => ({ state: wait ? 'held' : ${JSON.stringify(lock)}, release() {} });
const r = await prepareMigrate({ env: ${JSON.stringify(env)}, dir: ${JSON.stringify(dir)}, timeoutMs: 1, log() {}, notify: async (t) => notes.push(t), psql, runBackup, acquireLock });
process.stdout.write(JSON.stringify({ ...r, backups, notes: notes.length }));`);

  it('нет неприменённых → бэкапа нет', () => {
    expect(run(['001_init', '002_safe', '003_drop'], true, FULL)).toMatchObject(
      { action: 'migrate', backups: 0 },
    );
  });
  it('пустая БД (ни одной применённой) → бэкапа нет', () => {
    expect(run([], true, FULL)).toMatchObject({
      action: 'migrate',
      backups: 0,
    });
  });
  it('не узнали применённые → миграция как раньше', () => {
    expect(run(null, true, FULL)).toMatchObject({
      action: 'migrate',
      backups: 0,
    });
  });
  it('есть неприменённая → бэкап, затем миграция', () => {
    expect(run(['001_init', '002_safe'], true, FULL)).toMatchObject({
      action: 'migrate',
      backups: 1,
      notes: 0,
    });
  });
  it('безопасная миграция, бэкап упал → миграция и DM', () => {
    expect(run(['001_init', '003_drop'], false, FULL)).toMatchObject({
      action: 'migrate',
      backups: 1,
      notes: 1,
    });
  });
  it('безопасная без бэкапа (не настроен) → миграция и DM', () => {
    expect(run(['001_init', '003_drop'], false, {})).toMatchObject({
      action: 'migrate',
      backups: 0,
      notes: 1,
    });
  });
  it('копию снимает другой инстанс: безопасная → своей нет, миграция', () => {
    expect(run(['001_init', '003_drop'], false, FULL, 'busy')).toMatchObject({
      action: 'migrate',
      backed: false,
      backups: 0,
      notes: 0,
    });
  });
  it('копию снимает другой инстанс: разрушающая → ждёт лок, своя копия', () => {
    expect(run(['001_init', '002_safe'], true, FULL, 'busy')).toMatchObject({
      action: 'migrate',
      backed: true,
      backups: 1,
    });
  });
  it('разрушающая, бэкап упал → парковка', () => {
    expect(run(['001_init', '002_safe'], false, FULL)).toMatchObject({
      action: 'park',
      backups: 1,
    });
  });
  it('разрушающая, не настроен → парковка; с MIGRATE_WITHOUT_BACKUP=1 → миграция', () => {
    expect(run(['001_init', '002_safe'], false, {})).toMatchObject({
      action: 'park',
      backups: 0,
    });
    expect(
      run(['001_init', '002_safe'], false, { MIGRATE_WITHOUT_BACKUP: '1' }),
    ).toMatchObject({ action: 'migrate', notes: 1 });
  });
});

describe('queryApplied', () => {
  const q = (res: object) =>
    node(`import { queryApplied } from ${JSON.stringify(join(DEPLOY, 'migrate-backup.mjs'))};
const r = await queryApplied(async () => (${JSON.stringify(res)}));
process.stdout.write(JSON.stringify(r));`);

  it('код 0 → имена миграций', () => {
    expect(q({ code: 0, stdout: 'a\nb\n', stderr: '' })).toEqual(['a', 'b']);
  });
  it('таблицы нет (пустая БД) → []', () => {
    expect(
      q({
        code: 1,
        stdout: '',
        stderr: 'relation "_prisma_migrations" does not exist',
      }),
    ).toEqual([]);
  });
  it('иная ошибка → null', () => {
    expect(q({ code: 1, stdout: '', stderr: 'connection refused' })).toBeNull();
  });
});

describe('причина migrate-no-backup', () => {
  it('известна странице техработ, DM говорит про обход', () => {
    const r =
      node(`import { MAINTENANCE_REASONS } from ${JSON.stringify(join(DEPLOY, 'maintenance-page.mjs'))};
import { parkMessage } from ${JSON.stringify(join(DEPLOY, 'supervisor-status.mjs'))};
process.stdout.write(JSON.stringify({ known: 'migrate-no-backup' in MAINTENANCE_REASONS, text: parkMessage('migrate-no-backup', 1) }));`);
    expect(r.known).toBe(true);
    expect(r.text).toContain('MIGRATE_WITHOUT_BACKUP');
  });
});
