import type { Prisma } from '@prisma/client';

/**
 * Пункты удалённой записи, отмеченные в других живых: память о переводе, создании и отметке
 * «сделано» переходит к ним. `marked` — названное любой из них, `done` — названное более поздней:
 * она видела пункт сделанным, а ранняя «работали над» его сделанным не держит.
 */
export async function handOverPlanMarks(
  tx: Pick<Prisma.TransactionClient, 'therapistNote'>,
  pair: { therapistId: bigint; clientId: bigint },
  lost: {
    id: number;
    activated: number[];
    created: number[];
    completed: number[];
  },
): Promise<{ marked: Set<number>; done: Set<number> }> {
  const all = [...lost.activated, ...lost.created, ...lost.completed];
  const others = await tx.therapistNote.findMany({
    where: { ...pair, planItemIds: { hasSome: all } },
    select: {
      id: true,
      planItemIds: true,
      activatedPlanItemIds: true,
      createdPlanItemIds: true,
      completedPlanItemIds: true,
    },
  });
  for (const o of others) {
    const heirs = (mine: number[], theirs: number[]) =>
      mine.filter((id) => o.planItemIds.includes(id) && !theirs.includes(id));
    const moved = heirs(lost.activated, o.activatedPlanItemIds);
    const born = heirs(lost.created, o.createdPlanItemIds);
    const finished =
      o.id > lost.id ? heirs(lost.completed, o.completedPlanItemIds) : [];
    if (moved.length + born.length + finished.length > 0)
      await tx.therapistNote.update({
        where: { id: o.id },
        data: {
          activatedPlanItemIds: [...o.activatedPlanItemIds, ...moved],
          createdPlanItemIds: [...o.createdPlanItemIds, ...born],
          completedPlanItemIds: [...o.completedPlanItemIds, ...finished],
        },
      });
  }
  const named = (notes: typeof others) =>
    new Set(notes.flatMap((o) => o.planItemIds));
  return {
    marked: named(others),
    done: named(others.filter((o) => o.id > lost.id)),
  };
}
