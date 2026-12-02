import { PrismaService } from '../prisma/prisma.service';
import { dropPlanItemFromNotes } from './note-plan-link';

/**
 * Удаляет пункт плана; невыполненное задание, которым он выдан, снимается у
 * клиента в той же транзакции, id пункта уходит из записей сессий. Выполненное остаётся историей клиента.
 */
export async function removePlanItemWithTask(
  prisma: PrismaService,
  therapistId: bigint,
  item: { id: number; clientId: bigint; taskId: number | null },
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    if (item.taskId != null)
      await tx.userTask.deleteMany({
        where: {
          id: item.taskId,
          userId: item.clientId,
          assignedBy: therapistId,
          done: null,
        },
      });
    await dropPlanItemFromNotes(tx, therapistId, item.clientId, item.id);
    await tx.therapyPlanItem.delete({ where: { id: item.id } });
  });
}
