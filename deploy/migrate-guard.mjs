// Решение «что делать перед migrate deploy»: бэкап при неприменённых миграциях
// и запрет разрушающих миграций без свежей копии. Чистые функции — вызывает
// deploy/entrypoint.mjs; ввод-вывод (psql, бэкап, DM) подаётся снаружи.

const DESTRUCTIVE = [
  /\bDROP\s+(COLUMN|TABLE)\b/i,
  /\bALTER\s+COLUMN\s+("[^"]+"|\w+)\s+(SET\s+DATA\s+)?TYPE\b/i,
  /\bTRUNCATE\b/i,
  /\bDELETE\s+FROM\b/i,
];

/** Есть ли в тексте migration.sql операция, после которой данные не вернуть откатом образа. */
export function isDestructiveSql(sql) {
  const text = sql.replace(/--[^\n]*/g, '').replace(/\/\*[\s\S]*?\*\//g, '');
  return DESTRUCTIVE.some((re) => re.test(text));
}

/** Каталоги миграций, которых нет среди применённых (порядок каталога сохраняется). */
export function pendingMigrations(dirNames, appliedNames) {
  const applied = new Set(appliedNames);
  return dirNames.filter((n) => !applied.has(n));
}

/**
 * backup: 'ok' | 'fail' | 'unconfigured'. Возврат:
 * { action: 'migrate' | 'park', warn?: строка для лога и DM }.
 */
export function decideMigrate({ destructive, backup, override }) {
  if (backup === 'ok') return { action: 'migrate' };
  const why = backup === 'fail' ? 'бэкап не удался' : 'бэкап не настроен';
  if (!destructive) {
    return { action: 'migrate', warn: `${why}; миграции без разрушающих операций — применяю без копии` };
  }
  if (override) {
    return { action: 'migrate', warn: `${why}; разрушающая миграция идёт по MIGRATE_WITHOUT_BACKUP=1` };
  }
  return { action: 'park', warn: `${why}; в неприменённых миграциях есть разрушающие операции — миграция не запущена` };
}
