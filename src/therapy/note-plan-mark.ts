import type { Prisma } from '@prisma/client';
import {
  planItemsForTechniques,
  type NotePlanTechnique,
} from './note-plan-techniques';

type Pair = { therapistId: bigint; clientId: bigint };

/** Из присланных id остаются пункты этой пары; чужие и несуществующие отбрасываются молча. */
async function ownedPlanItemIds(
  tx: Prisma.TransactionClient,
  pair: Pair,
  ids: number[] | undefined,
): Promise<number[]> {
  const uniq = [...new Set(ids ?? [])];
  if (uniq.length === 0) return [];
  const rows = await tx.therapyPlanItem.findMany({
    where: { id: { in: uniq }, ...pair },
    select: { id: true },
  });
  const owned = new Set(rows.map((r) => r.id));
  return uniq.filter((id) => owned.has(id));
}

/**
 * Что отметит запись: выбранные пункты и пункты техник. `activated` — те, что она переведёт
 * planned → active, `fromWork` — созданные ею: по ним удаление откатит (note-plan-link.ts).
 */
export async function markPlanItems(
  tx: Prisma.TransactionClient,
  pair: Pair,
  body: { planItemIds?: number[]; planTechniques?: NotePlanTechnique[] },
) {
  const picked = await ownedPlanItemIds(tx, pair, body.planItemIds);
  const work = await planItemsForTechniques(tx, pair, body.planTechniques);
  const planItemIds = [
    ...new Set([...picked, ...work.marked, ...work.created]),
  ];
  const planned =
    planItemIds.length === 0
      ? []
      : await tx.therapyPlanItem.findMany({
          where: { id: { in: planItemIds }, ...pair, status: 'planned' },
          select: { id: true },
        });
  return {
    planItemIds,
    activated: planned.map((r) => r.id),
    fromWork: work.created,
  };
}

export async function activatePlanItems(
  tx: Prisma.TransactionClient,
  pair: Pair,
  ids: number[],
): Promise<void> {
  if (ids.length === 0) return;
  await tx.therapyPlanItem.updateMany({
    where: { id: { in: ids }, ...pair, status: 'planned' },
    data: { status: 'active' },
  });
}
