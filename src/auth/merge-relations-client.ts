import { Prisma } from '@prisma/client';
import { endClientRelations } from '../therapy/end-client-relations';
import { CLIENT_LEFT } from '../therapy/relation-end-reason';
import { lockTherapyClient } from '../therapy/therapy-client-lock';

/**
 * Один активный терапевт на клиента (индекс TherapyRelation_active_clientId_key,
 * Т1): у target он уже есть — связь source завершается как обычное отключение
 * клиента (со снятием «заданий от терапевта»), а не переезжает. Лок по
 * target держит параллельный `join` до commit: count видит его связь.
 */
export async function endSourceClientIfTargetHasTherapist(
  tx: Prisma.TransactionClient,
  sourceId: bigint,
  targetId: bigint,
): Promise<void> {
  await lockTherapyClient(tx, targetId);
  const has = await tx.therapyRelation.count({
    where: { clientId: targetId, status: 'active' },
  });
  if (has > 0)
    await endClientRelations(tx, { clientId: sourceId }, CLIENT_LEFT);
}
