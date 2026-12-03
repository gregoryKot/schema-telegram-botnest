import { PrismaService } from '../prisma/prisma.service';
import { requireAffected } from '../utils/require-affected';

type Tx = Pick<PrismaService, 'therapistNote' | 'therapyPlanItem'>;

/** Удаление записи сессии: пункт, который записи перевели в «в работе», возвращается в «planned»,
 * когда удалена последняя живая запись с ним; до того память о переводе переходит к живым записям. */
export async function deleteNoteRevertingPlan(
  prisma: PrismaService,
  therapistId: bigint,
  note: { id: number; clientId: bigint },
): Promise<void> {
  await prisma.$transaction(async (tx: Tx) => {
    const row = await tx.therapistNote.findFirst({
      where: { id: note.id, therapistId },
      select: { activatedPlanItemIds: true },
    });
    await requireAffected(
      tx.therapistNote.deleteMany({ where: { id: note.id, therapistId } }),
    );
    const ids = row?.activatedPlanItemIds ?? [];
    if (ids.length === 0) return;
    const others = await tx.therapistNote.findMany({
      where: {
        therapistId,
        clientId: note.clientId,
        planItemIds: { hasSome: ids },
      },
      select: { id: true, planItemIds: true, activatedPlanItemIds: true },
    });
    for (const o of others) {
      const inherit = ids.filter(
        (id) =>
          o.planItemIds.includes(id) && !o.activatedPlanItemIds.includes(id),
      );
      if (inherit.length > 0)
        await tx.therapistNote.update({
          where: { id: o.id },
          data: {
            activatedPlanItemIds: [...o.activatedPlanItemIds, ...inherit],
          },
        });
    }
    const marked = new Set(others.flatMap((o) => o.planItemIds));
    const back = ids.filter((id) => !marked.has(id));
    if (back.length === 0) return;
    await tx.therapyPlanItem.updateMany({
      where: {
        id: { in: back },
        therapistId,
        clientId: note.clientId,
        status: 'active',
      },
      data: { status: 'planned' },
    });
  });
}
