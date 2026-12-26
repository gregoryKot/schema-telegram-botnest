import { Prisma } from '@prisma/client';
import { foldConceptConflicts } from './merge-concept-fold';
import { foldFullConceptConflicts } from './merge-full-concept-fold';

// Записи терапевта, которые при конфликте ключа не должны пропасть, переезжают на
// итоговый аккаунт ДО общих DELETE в merge.service.ts / merge-therapist-side.ts.

// Заявка терапевта: unique по userId, при коллизии побеждал target. Одобренная
// заявка source проигрывала pending у target, и «отклонено» потом снимало роль.
// Теперь побеждает более сильная: одобренная > ожидающая > отклонённая.
const RANK = { approved: 2, pending: 1, rejected: 0 } as const;

export async function reconcileTherapistRequests(
  tx: Prisma.TransactionClient,
  sourceId: bigint,
  targetId: bigint,
): Promise<void> {
  const [src, tgt] = await Promise.all([
    tx.therapistRequest.findUnique({ where: { userId: sourceId } }),
    tx.therapistRequest.findUnique({ where: { userId: targetId } }),
  ]);
  if (!src || !tgt) return;
  if (RANK[src.status] > RANK[tgt.status])
    await tx.therapistRequest.delete({ where: { userId: targetId } });
}

// «Путь» одного клиента у обоих аккаунтов: этапы source (с привязанными пунктами
// плана) дописываются в конец пути target; опустевшая строка пути source уйдёт
// общим DELETE merge-therapist-side.ts.
export async function foldPathConflicts(
  tx: Prisma.TransactionClient,
  sourceId: bigint,
  targetId: bigint,
): Promise<number> {
  let folded = 0;
  for (const [side, other] of [
    ['therapistId', 'clientId'],
    ['clientId', 'therapistId'],
  ] as const) {
    const rows = await tx.therapyPath.findMany({
      where: { [side]: sourceId, NOT: { [other]: targetId } },
      select: { id: true, therapistId: true, clientId: true },
    });
    for (const row of rows) {
      const mine = await tx.therapyPath.findFirst({
        where: { [side]: targetId, [other]: row[other] },
        select: { id: true },
      });
      if (!mine) continue;
      const last = await tx.therapyPathPhase.aggregate({
        where: { pathId: mine.id },
        _max: { position: true },
      });
      await tx.therapyPathPhase.updateMany({
        where: { pathId: row.id },
        data: {
          pathId: mine.id,
          position: { increment: (last._max.position ?? -1) + 1 },
        },
      });
      folded++;
    }
  }
  return folded;
}

// Одна точка входа для merge.service.ts: до общих DELETE/UPDATE слияния.
export async function foldTherapistConflicts(
  tx: Prisma.TransactionClient,
  sourceId: bigint,
  targetId: bigint,
): Promise<void> {
  await reconcileTherapistRequests(tx, sourceId, targetId);
  await foldConceptConflicts(tx, sourceId, targetId);
  await foldFullConceptConflicts(tx, sourceId, targetId);
  await foldPathConflicts(tx, sourceId, targetId);
}
