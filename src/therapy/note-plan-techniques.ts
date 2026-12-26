import type { Prisma } from '@prisma/client';
import { currentPhaseIndex } from '../../shared/src/therapy/path/pathPlan';
import { phasesInOrder } from './therapy-path.view';
import { encryptPlan } from './therapy-plan.view';

export interface NotePlanTechnique {
  text: string;
  sourceAddress: string;
  rubric: string;
}

/** `technique:<id>` — статья адреса; разделы одной техники считаются одной техникой. */
const article = (address: string) => address.split('/')[0];

const RANK = ['active', 'planned'];
const rank = (status: string) => (RANK.indexOf(status) + 3) % 3;

/**
 * Техники записи сессии → пункты плана пары: есть пункт с этой техникой — он отмечается,
 * нет — создаётся «в работе» в идущей фазе пути (идущей нет — «без фазы»). Без пути план не трогается.
 */
export async function planItemsForTechniques(
  tx: Prisma.TransactionClient,
  pair: { therapistId: bigint; clientId: bigint },
  techniques: NotePlanTechnique[] | undefined,
): Promise<{ marked: number[]; created: number[] }> {
  const marked: number[] = [];
  const created: number[] = [];
  if (!techniques?.length) return { marked, created };
  const path = await tx.therapyPath.findFirst({
    where: pair,
    select: { id: true },
  });
  if (!path) return { marked, created };
  const phases = await phasesInOrder(tx, path.id);
  const phaseId = phases[currentPhaseIndex(phases)]?.id ?? null;
  const items = await tx.therapyPlanItem.findMany({
    where: pair,
    select: {
      id: true,
      status: true,
      position: true,
      sourceAddress: true,
      sourceKind: true,
      sourceId: true,
    },
  });
  let position = Math.max(-1, ...items.map((i) => i.position));
  const unique = new Map(
    techniques.map((t) => [article(t.sourceAddress), t] as const),
  );
  for (const [key, t] of unique) {
    const same = items
      .filter((i) =>
        i.sourceAddress
          ? article(i.sourceAddress) === key
          : i.sourceKind === 'technique' && `technique:${i.sourceId}` === key,
      )
      .sort((a, b) => rank(a.status) - rank(b.status))[0];
    if (same) {
      marked.push(same.id);
      continue;
    }
    position += 1;
    const row = await tx.therapyPlanItem.create({
      data: encryptPlan({
        ...pair,
        rubric: t.rubric,
        text: t.text,
        status: 'active',
        position,
        sourceAddress: t.sourceAddress,
        phaseId,
      }),
      select: { id: true },
    });
    created.push(row.id);
  }
  return { marked, created };
}
