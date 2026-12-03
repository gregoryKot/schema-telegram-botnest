// Один бэкап перед миграцией на выкат: два инстанса стартуют разом, а CronLease
// на старте недоступен. Session advisory lock держит долгоживущий psql — сессия
// закрылась (release/смерть процесса), лок снят. Ключ не совпадает с локом
// Prisma migrate (72707369), так что migrate deploy он не задерживает.
import { spawn as nodeSpawn } from 'node:child_process';
import { createRequire } from 'node:module';

const { pgEnvFromUrl } = createRequire(import.meta.url)('./pg-url-env.cjs');

export const BACKUP_LOCK_KEY = 7342519001;
const ANSWER_TIMEOUT_MS = 30_000;

/**
 * → { state: 'held' | 'busy' | 'unknown', release() }. Не бросает; 'unknown' —
 * psql/БД не ответили, тогда копию снимаем как раньше, без лока. wait — ждать
 * освобождения лока (до timeoutMs) вместо мгновенного 'busy'.
 */
export function acquireBackupLock({ env, wait = false, spawn = nodeSpawn, timeoutMs = ANSWER_TIMEOUT_MS }) {
  return new Promise((resolve) => {
    let child;
    let out = '';
    let done = false;
    const release = () => {
      try {
        child?.stdin.end();
      } catch {
        /* сессия уже закрыта — лока нет */
      }
    };
    const finish = (state) => {
      if (done) return;
      done = true;
      clearTimeout(timer);
      if (state !== 'held') release();
      resolve({ state, release });
    };
    const timer = setTimeout(() => {
      child?.kill('SIGTERM');
      finish('unknown');
    }, timeoutMs);
    try {
      const args = ['-X', '-q', '-A', '-t', '-v', 'ON_ERROR_STOP=1', '-f', '-'];
      child = spawn('psql', args, { env: { ...env, ...pgEnvFromUrl(env.DATABASE_URL) } });
    } catch {
      finish('unknown');
      return;
    }
    child.on('error', () => finish('unknown'));
    child.on('close', () => finish('unknown'));
    child.stdin.on('error', () => {});
    child.stdout.on('data', (chunk) => {
      out += chunk;
      const m = /^([tf])$/m.exec(out);
      if (m) finish(m[1] === 't' ? 'held' : 'busy');
    });
    const take = wait
      ? `SELECT true FROM (SELECT pg_advisory_lock(${BACKUP_LOCK_KEY})) s;`
      : `SELECT pg_try_advisory_lock(${BACKUP_LOCK_KEY});`;
    child.stdin.write(`${take}\n`);
  });
}

/**
 * Бэкап под локом → 'ok' | 'fail' | 'peer'. 'peer' — копию уже снимает другой
 * инстанс: свою пропускаем. Разрушающую миграцию на чужую копию не пускаем (её
 * исход неизвестен) — ждём, пока лок освободится, и снимаем свою.
 */
export async function runLockedBackup({ env, timeoutMs, destructive, log, runBackup, acquireLock = acquireBackupLock }) {
  let lock = await acquireLock({ env });
  try {
    if (lock.state === 'busy' && !destructive) {
      log('[migrate-guard] копию перед миграцией снимает другой инстанс — свою пропускаю');
      return 'peer';
    }
    if (lock.state === 'busy') {
      log('[migrate-guard] копию снимает другой инстанс, миграция разрушающая — жду и снимаю свою');
      lock = await acquireLock({ env, wait: true, timeoutMs });
    }
    if (lock.state === 'unknown') log('[migrate-guard] лок бэкапа не взят (psql не ответил) — копия без лока');
    const res = await runBackup({ env, timeoutMs });
    log(res.ok ? res.okLine : `[migrate-guard] бэкап не удался: ${res.reason}`);
    return res.ok ? 'ok' : 'fail';
  } finally {
    lock.release();
  }
}
