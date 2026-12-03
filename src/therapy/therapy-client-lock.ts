import { Prisma } from '@prisma/client';

/**
 * Транзакционный advisory-lock «активная связь клиента»: сериализует `join`
 * (захват кода) и слияние аккаунтов по одному clientId, иначе проверка
 * «у клиента уже есть терапевт» и запись связи расходятся (23505 и откат).
 * `$executeRaw`, не `$queryRaw`: колонку `void` драйвер не читает.
 */
export async function lockTherapyClient(
  tx: Pick<Prisma.TransactionClient, '$executeRaw'>,
  clientId: bigint,
): Promise<void> {
  const key = `therapy-client:${clientId}`;
  await tx.$executeRaw(
    Prisma.sql`SELECT pg_advisory_xact_lock(hashtext(${key}))`,
  );
}
