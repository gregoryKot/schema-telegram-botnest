import { PrismaService } from '../prisma/prisma.service';
import { requireAffected } from '../utils/require-affected';
import { handOverPlanMarks } from './note-plan-handover';

/** Удаление записи сессии: сделанное ею снова открыто, взятое из «намечено» возвращается туда,
 * созданное из техники удаляется, пока не выдано заданием; отмеченные другими записями остаются. */
export async function deleteNoteRevertingPlan(
  prisma: PrismaService,
  therapistId: bigint,
  note: { id: number; clientId: bigint },
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const row = await tx.therapistNote.findFirst({
      where: { id: note.id, therapistId },
      select: {
        activatedPlanItemIds: true,
        createdPlanItemIds: true,
        completedPlanItemIds: true,
      },
    });
    await requireAffected(
      tx.therapistNote.deleteMany({ where: { id: note.id, therapistId } }),
    );
    const activated = row?.activatedPlanItemIds ?? [];
    const created = row?.createdPlanItemIds ?? [];
    const completed = row?.completedPlanItemIds ?? [];
    if (activated.length + created.length + completed.length === 0) return;
    const pair = { therapistId, clientId: note.clientId };
    const { marked, done } = await handOverPlanMarks(tx, pair, {
      id: note.id,
      activated,
      created,
      completed,
    });
    const free = (ids: number[]) => ids.filter((id) => !marked.has(id));
    const back = async (ids: number[], from: string, to: string) => {
      if (ids.length === 0) return;
      await tx.therapyPlanItem.updateMany({
        where: { id: { in: ids }, ...pair, status: from },
        data: { status: to },
      });
    };
    const reopened = completed.filter((id) => !done.has(id));
    const planned = free(reopened).filter((id) => activated.includes(id));
    await back(planned, 'done', 'planned');
    await back(
      reopened.filter((id) => !planned.includes(id)),
      'done',
      'active',
    );
    await back(free(activated), 'active', 'planned');
    if (free(created).length > 0)
      await tx.therapyPlanItem.deleteMany({
        where: {
          id: { in: free(created) },
          ...pair,
          status: { in: ['active', 'done'] },
          taskId: null,
        },
      });
  });
}
