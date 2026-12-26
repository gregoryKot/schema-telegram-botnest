import { PrismaService } from '../prisma/prisma.service';

/**
 * Пункт правил человек: удаление записи, создавшей его из техники, пункт больше не трогает.
 * Сменил и статус (`status`) — запись забывает и свои перевод в работу и отметку «сделано».
 */
export async function forgetPlanItem(
  tx: Pick<PrismaService, 'therapistNote'>,
  pair: { therapistId: bigint; clientId: bigint },
  itemId: number,
  status: boolean,
): Promise<void> {
  const has = { has: itemId };
  const notes = await tx.therapistNote.findMany({
    where: {
      ...pair,
      OR: [
        { createdPlanItemIds: has },
        ...(status
          ? [{ activatedPlanItemIds: has }, { completedPlanItemIds: has }]
          : []),
      ],
    },
    select: {
      id: true,
      createdPlanItemIds: true,
      activatedPlanItemIds: true,
      completedPlanItemIds: true,
    },
  });
  const rest = (ids: number[]) => ids.filter((x) => x !== itemId);
  for (const n of notes)
    await tx.therapistNote.update({
      where: { id: n.id },
      data: {
        createdPlanItemIds: rest(n.createdPlanItemIds),
        ...(status && {
          activatedPlanItemIds: rest(n.activatedPlanItemIds),
          completedPlanItemIds: rest(n.completedPlanItemIds),
        }),
      },
    });
}
