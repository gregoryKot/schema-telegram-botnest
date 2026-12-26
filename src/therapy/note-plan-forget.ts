import { PrismaService } from '../prisma/prisma.service';

/** Пункт правил человек: удаление записи, создавшей его из техники, пункт больше не трогает. */
export async function forgetCreatedPlanItem(
  tx: Pick<PrismaService, 'therapistNote'>,
  therapistId: bigint,
  clientId: bigint,
  itemId: number,
): Promise<void> {
  const notes = await tx.therapistNote.findMany({
    where: { therapistId, clientId, createdPlanItemIds: { has: itemId } },
    select: { id: true, createdPlanItemIds: true },
  });
  for (const n of notes)
    await tx.therapistNote.update({
      where: { id: n.id },
      data: {
        createdPlanItemIds: n.createdPlanItemIds.filter((x) => x !== itemId),
      },
    });
}
