import type { Prisma } from '@prisma/client';

/**
 * Пункты удалённой записи, отмеченные в других живых: память о переводе и создании переходит
 * к ним. Возвращает всё, что эти записи отмечают, — такие пункты не откатываются.
 */
export async function handOverPlanMarks(
  tx: Pick<Prisma.TransactionClient, 'therapistNote'>,
  pair: { therapistId: bigint; clientId: bigint },
  activated: number[],
  created: number[],
): Promise<Set<number>> {
  const others = await tx.therapistNote.findMany({
    where: { ...pair, planItemIds: { hasSome: [...activated, ...created] } },
    select: {
      id: true,
      planItemIds: true,
      activatedPlanItemIds: true,
      createdPlanItemIds: true,
    },
  });
  for (const o of others) {
    const heirs = (mine: number[], theirs: number[]) =>
      mine.filter((id) => o.planItemIds.includes(id) && !theirs.includes(id));
    const moved = heirs(activated, o.activatedPlanItemIds);
    const born = heirs(created, o.createdPlanItemIds);
    if (moved.length + born.length > 0)
      await tx.therapistNote.update({
        where: { id: o.id },
        data: {
          activatedPlanItemIds: [...o.activatedPlanItemIds, ...moved],
          createdPlanItemIds: [...o.createdPlanItemIds, ...born],
        },
      });
  }
  return new Set(others.flatMap((o) => o.planItemIds));
}
