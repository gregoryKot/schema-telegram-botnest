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

const OPEN = ['planned', 'active'];

/**
 * Что отметит запись. `completed` — сделанные ею (отмеченные и техники записи), `activated` — взятые
 * из «намечено», `fromWork` — созданные ею: по ним удаление откатит (note-plan-link.ts).
 */
export async function markPlanItems(
  tx: Prisma.TransactionClient,
  pair: Pair,
  body: {
    planItemIds?: number[];
    donePlanItemIds?: number[];
    planTechniques?: NotePlanTechnique[];
  },
) {
  const picked = await ownedPlanItemIds(tx, pair, body.planItemIds);
  const done = await ownedPlanItemIds(tx, pair, body.donePlanItemIds);
  const work = await planItemsForTechniques(tx, pair, body.planTechniques);
  const planItemIds = [
    ...new Set([...picked, ...done, ...work.marked, ...work.created]),
  ];
  const open =
    planItemIds.length === 0
      ? []
      : await tx.therapyPlanItem.findMany({
          where: { id: { in: planItemIds }, ...pair, status: { in: OPEN } },
          select: { id: true, status: true },
        });
  const finishing = new Set([...done, ...work.marked]);
  return {
    planItemIds,
    activated: open.filter((r) => r.status === 'planned').map((r) => r.id),
    completed: open.filter((r) => finishing.has(r.id)).map((r) => r.id),
    fromWork: work.created,
  };
}

/** `at` — время записи: по нему лист сессии убирает отмеченное. */
export async function applyPlanMarks(
  tx: Prisma.TransactionClient,
  pair: Pair,
  { activated, completed }: { activated: number[]; completed: number[] },
  at: Date,
): Promise<void> {
  const started = activated.filter((id) => !completed.includes(id));
  if (started.length > 0)
    await tx.therapyPlanItem.updateMany({
      where: { id: { in: started }, ...pair, status: 'planned' },
      data: { status: 'active' },
    });
  if (completed.length > 0)
    await tx.therapyPlanItem.updateMany({
      where: { id: { in: completed }, ...pair, status: { in: OPEN } },
      data: { status: 'done', updatedAt: at },
    });
}
