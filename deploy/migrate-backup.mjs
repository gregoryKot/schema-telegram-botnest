// Бэкап перед migrate deploy (ввод-вывод вокруг чистого migrate-guard.mjs).
// Нет неприменённых миграций → ничего не делаем; есть → тот же скрипт бэкапа,
// что у планировщика (backup-scheduler.cjs), и решение decideMigrate.
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { spawn } from 'node:child_process';
import scheduler from './backup-scheduler.cjs';
import { decideMigrate, isDestructiveSql, pendingMigrations } from './migrate-guard.mjs';
import { runLockedBackup } from './migrate-backup-lock.mjs';

const APPLIED_SQL = 'SELECT migration_name FROM _prisma_migrations WHERE finished_at IS NOT NULL;';

/** Имена применённых миграций; null — не узнали (psql/БД), [] — таблицы ещё нет (пустая БД). */
export async function queryApplied(psql) {
  const res = await psql(APPLIED_SQL, {});
  if (res.code === 0) return res.stdout.split('\n').map((s) => s.trim()).filter(Boolean);
  return /does not exist/.test(res.stderr) ? [] : null;
}

function readMigrations(dir) {
  const names = readdirSync(dir, { withFileTypes: true })
    .filter((d) => d.isDirectory())
    .map((d) => d.name)
    .sort();
  return { names, sql: (n) => readFileSync(join(dir, n, 'migration.sql'), 'utf8') };
}

/**
 * → { action: 'migrate' | 'park', backed: boolean }. Не бросает: сбой самой
 * проверки не должен останавливать деплой — тогда миграция идёт как раньше.
 */
export async function prepareMigrate({ env, dir, timeoutMs, log, notify, psql, runBackup, acquireLock }) {
  try {
    const applied = await queryApplied(psql ?? scheduler.makePsql({ spawn, env }));
    if (applied === null) {
      log('[migrate-guard] не удалось узнать применённые миграции — проверка пропущена');
      return { action: 'migrate', backed: false };
    }
    const { names, sql } = readMigrations(dir);
    const pending = pendingMigrations(names, applied);
    if (pending.length === 0 || applied.length === 0) return { action: 'migrate', backed: false };

    const destructive = pending.some((n) => isDestructiveSql(sql(n)));
    let backup = 'unconfigured';
    if (scheduler.missingEnv(env).length === 0) {
      log(`[migrate-guard] неприменённых миграций: ${pending.length} — делаю бэкап перед migrate deploy`);
      backup = await runLockedBackup({ env, timeoutMs, destructive, log, runBackup: runBackup ?? scheduler.runBackupScript, acquireLock });
    }
    const ok = backup === 'peer' ? 'ok' : backup; // копию снимает другой инстанс
    const d = decideMigrate({ destructive, backup: ok, override: env.MIGRATE_WITHOUT_BACKUP === '1' });
    if (d.warn) {
      log(`[migrate-guard] ${d.warn}`);
      await notify(`⚠️ Перед миграцией: ${d.warn}.`);
    }
    return { action: d.action, backed: backup === 'ok' };
  } catch (e) {
    log(`[migrate-guard] проверка упала: ${String(e?.message).slice(0, 200)} — миграция идёт без неё`);
    return { action: 'migrate', backed: false };
  }
}
