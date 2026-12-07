import { Prisma } from '@prisma/client';

type RawTx = Pick<Prisma.TransactionClient, '$executeRaw'>;

// AppActivity с одной датой у обоих аккаунтов: строку source потом удалит
// DELETE…EXISTS из UNIQUE_RULES. Сайт «сильнее» бота — если в source был
// заход с сайта, день у target становится 'app' (иначе доля «только через
// бота» в /stats завышена). Звать в транзакции слияния до DELETE…EXISTS.
export async function keepAppSource(
  tx: RawTx,
  sourceId: bigint,
  targetId: bigint,
): Promise<void> {
  await tx.$executeRaw(Prisma.sql`
    UPDATE "AppActivity" tgt SET "source" = 'app'
    WHERE tgt."userId" = ${targetId} AND tgt."source" <> 'app'
      AND EXISTS (
        SELECT 1 FROM "AppActivity" src
        WHERE src."userId" = ${sourceId} AND src."date" = tgt."date"
          AND src."source" = 'app'
      )
  `);
}
