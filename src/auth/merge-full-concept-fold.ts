import { Prisma } from '@prisma/client';
import { absorbFullConcept } from '../therapy/full-concept.absorb';

// «Полная концептуализация» одного клиента у обоих аккаунтов: остаётся строка
// target, строка source вливается в неё (full-concept.absorb.ts) ДО общих
// DELETE merge-therapist-side.ts.
export async function foldFullConceptConflicts(
  tx: Prisma.TransactionClient,
  sourceId: bigint,
  targetId: bigint,
): Promise<void> {
  for (const [side, other] of [
    ['therapistId', 'clientId'],
    ['clientId', 'therapistId'],
  ] as const) {
    const rows = await tx.fullConcept.findMany({
      where: { [side]: sourceId, NOT: { [other]: targetId } },
    });
    for (const row of rows) {
      const mine = await tx.fullConcept.findFirst({
        where: { [side]: targetId, [other]: row[other] },
      });
      if (!mine) continue;
      const { therapistId, clientId } = mine;
      await absorbFullConcept(tx, mine, row, { therapistId, clientId });
    }
  }
}
