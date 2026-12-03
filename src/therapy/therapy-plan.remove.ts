import { PrismaService } from '../prisma/prisma.service';
import { dropPlanItemFromNotes } from './note-plan-link';
import { cancelTaskAssigned } from '../notification/cancel-task-assigned';

// Удаляет пункт плана, его невыполненное задание и уведомление о нём; id пункта уходит из записей.
export async function removePlanItemWithTask(
  prisma: PrismaService,
  therapistId: bigint,
  item: { id: number; clientId: bigint; taskId: number | null },
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    if (item.taskId != null) {
      await cancelTaskAssigned(tx, item.clientId, item.taskId);
      await tx.userTask.deleteMany({
        where: {
          id: item.taskId,
          userId: item.clientId,
          assignedBy: therapistId,
          done: null,
        },
      });
    }
    await dropPlanItemFromNotes(tx, therapistId, item.clientId, item.id);
    await tx.therapyPlanItem.delete({ where: { id: item.id } });
  });
}
