// Фейк `$transaction` + pg_advisory_xact_lock: транзакции с одним ключом
// выстраиваются в очередь и отпускают лок на выходе, как в Postgres.
export function withAdvisoryTx<T extends object>(db: T) {
  const tails = new Map<string, Promise<void>>();
  return Object.assign(db, {
    $transaction: async <R>(fn: (tx: unknown) => Promise<R>): Promise<R> => {
      let release: () => void = () => {};
      const tx = Object.create(db) as Record<string, unknown>;
      tx.$executeRaw = async (_sql: TemplateStringsArray, key: string) => {
        const prev = tails.get(key);
        tails.set(key, new Promise<void>((done) => (release = done)));
        await prev;
        return 1;
      };
      try {
        return await fn(tx);
      } finally {
        release();
      }
    },
  });
}
