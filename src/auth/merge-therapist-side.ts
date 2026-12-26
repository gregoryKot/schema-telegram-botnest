import { Prisma } from '@prisma/client';
import { THERAPIST_SIDE_TABLES } from './merge-therapist-side.tables';

// Строки терапевта о клиенте (therapistId / clientId) — список в
// merge-therapist-side.tables.ts. Обе стороны переезжают на
// target; clientId бывает отрицательным (офлайн-клиент) — remap это покрывает.
// Имена таблиц и колонок — литералы того файла, не внешние данные.
type Side = 'therapistId' | 'clientId';

// Совпадение остальных колонок ключа: ` AND t."c" = s."c"` по каждой, кроме side.
const sameKey = (unique: readonly string[], side: Side): Prisma.Sql =>
  Prisma.raw(
    unique
      .filter((c) => c !== side)
      .map((c) => ` AND t."${c}" = s."${c}"`)
      .join(''),
  );

export async function remapTherapistSideRows(
  tx: Prisma.TransactionClient,
  sourceId: bigint,
  targetId: bigint,
): Promise<void> {
  for (const { table, unique } of THERAPIST_SIDE_TABLES) {
    if (unique)
      await tx.$executeRaw(Prisma.sql`
        DELETE FROM ${table} s USING ${table} t
        WHERE s."therapistId" = ${sourceId} AND t."therapistId" = ${targetId}${sameKey(unique, 'therapistId')}
      `);
    await tx.$executeRaw(Prisma.sql`
      UPDATE ${table} SET "therapistId" = ${targetId}
      WHERE "therapistId" = ${sourceId} AND "clientId" <> ${targetId}
    `);
    if (unique)
      await tx.$executeRaw(Prisma.sql`
        DELETE FROM ${table} s USING ${table} t
        WHERE s."clientId" = ${sourceId} AND t."clientId" = ${targetId}${sameKey(unique, 'clientId')}
      `);
    await tx.$executeRaw(Prisma.sql`
      UPDATE ${table} SET "clientId" = ${targetId}
      WHERE "clientId" = ${sourceId} AND "therapistId" <> ${targetId}
    `);
    // Остаток — петли «терапевт сам себе клиент»: удаляются.
    await tx.$executeRaw(Prisma.sql`
      DELETE FROM ${table} WHERE "therapistId" = ${sourceId} OR "clientId" = ${sourceId}
    `);
  }
}
