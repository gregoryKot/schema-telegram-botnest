import { PrismaService } from '../prisma/prisma.service';
import { lockTherapyClient } from './therapy-client-lock';
import { resolveClaimConflict } from './therapy-invite-conflict';

/**
 * Атомарный захват кода: find→update пропускал двух клиентов подряд на один
 * код (второй затирал первого). Условия — в самом UPDATE, выигрывает тот, у
 * кого count === 1 (T5). Два кода одного терапевта, применённые одним
 * клиентом одновременно: частичный unique TherapyRelation_active_pair_key
 * пропустил одного, для проигравшего (23505) это ветка «уже подключён» → true.
 * `dropAlias`: до сверки (S8) связь живёт без имени офлайн-карточки.
 */
export async function claimTherapyInvite(
  prisma: PrismaService,
  code: string,
  clientId: bigint,
  dropAlias = false,
): Promise<boolean> {
  const alias = dropAlias ? { clientAlias: null } : {};
  try {
    // Лок — общий со слиянием аккаунтов (merge-relations-client.ts).
    const claimed = await prisma.$transaction(async (tx) => {
      await lockTherapyClient(tx, clientId);
      return tx.therapyRelation.updateMany({
        where: {
          code,
          status: 'pending',
          clientId: null,
          therapistId: { not: clientId },
        },
        data: { clientId, status: 'active', ...alias },
      });
    });
    return claimed.count === 1;
  } catch (e) {
    return resolveClaimConflict(prisma, code, clientId, e);
  }
}
