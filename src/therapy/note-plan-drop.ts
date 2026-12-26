import { PrismaService } from '../prisma/prisma.service';

/** Удаление пункта плана: его id уходит из записей сессий пары (в транзакции удаления). */
export async function dropPlanItemFromNotes(
  tx: Pick<PrismaService, 'therapistNote'>,
  therapistId: bigint,
  clientId: bigint,
  itemId: number,
): Promise<void> {
  const notes = await tx.therapistNote.findMany({
    where: {
      therapistId,
      clientId,
      OR: [
        { planItemIds: { has: itemId } },
        { activatedPlanItemIds: { has: itemId } },
        { createdPlanItemIds: { has: itemId } },
        { completedPlanItemIds: { has: itemId } },
      ],
    },
    select: {
      id: true,
      planItemIds: true,
      activatedPlanItemIds: true,
      createdPlanItemIds: true,
      completedPlanItemIds: true,
    },
  });
  for (const n of notes)
    await tx.therapistNote.update({
      where: { id: n.id },
      data: {
        planItemIds: n.planItemIds.filter((x) => x !== itemId),
        activatedPlanItemIds: n.activatedPlanItemIds.filter(
          (x) => x !== itemId,
        ),
        createdPlanItemIds: n.createdPlanItemIds.filter((x) => x !== itemId),
        completedPlanItemIds: n.completedPlanItemIds.filter(
          (x) => x !== itemId,
        ),
      },
    });
}
