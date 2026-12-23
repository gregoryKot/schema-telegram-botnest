// `$queryRaw` счётчика ThrottleHit (postgres-throttle-storage.ts) для фейка:
// только счёт без блокировки — семантику SQL держит живой throttle-storage.e2e.
type Sql = { strings?: readonly string[]; values?: unknown[] };

export function withThrottleHit(next: jest.Mock) {
  const hits = new Map<string, number>();
  return jest.fn((query: unknown, ...values: unknown[]) => {
    const sql = Array.isArray(query)
      ? query.join('?')
      : ((query as Sql)?.strings ?? []).join('?');
    if (!sql.includes('INSERT INTO "ThrottleHit"')) return next(query);
    const [key, expiresAt] = (
      Array.isArray(query) ? values : ((query as Sql).values ?? [])
    ) as [string, Date];
    hits.set(key, (hits.get(key) ?? 0) + 1);
    return Promise.resolve([
      { hits: hits.get(key), expiresAt, blockedUntil: null },
    ]);
  });
}
