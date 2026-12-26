// Сборка пути одним действием: старт фазы и первые дела в той же транзакции, замена только что собранного.
import { BadRequestException, ConflictException } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { pathView, phasesInOrder } from './therapy-path.view';
import { encryptPlan } from './therapy-plan.view';

type Tx = Prisma.TransactionClient;
interface Pair {
  therapistId: bigint;
  clientId: bigint;
}

export interface PathSeedItem {
  rubric: string;
  text: string;
  sourceAddress?: string;
}

/** Фаза `index` идёт с дня `date`, фазы до неё пройдены (клиент уже в терапии). */
export async function startAt(
  tx: Tx,
  pathId: number,
  index: number,
  date: string,
  builtAt: Date,
): Promise<number | null> {
  const phases = await phasesInOrder(tx, pathId);
  // Свой шаблон может быть без фаз: начинать нечего.
  if (phases.length === 0 && index === 0) return null;
  if (index >= phases.length) throw new BadRequestException('No such phase');
  for (const [i, phase] of phases.slice(0, index + 1).entries())
    await tx.therapyPathPhase.update({
      where: { id: phase.id },
      data: {
        startedAt: date,
        updatedAt: builtAt,
        ...(i < index && { endedAt: date }),
      },
    });
  return phases[index].id;
}

/** Дела «на сессию» идущей фазы; время сборки `builtAt` метит их как нетронутые. */
export async function seedItems(
  tx: Tx,
  pair: Pair,
  phaseId: number,
  items: PathSeedItem[],
  builtAt: Date,
): Promise<void> {
  const last = await tx.therapyPlanItem.findFirst({
    where: { ...pair },
    orderBy: { position: 'desc' },
    select: { position: true },
  });
  let position = (last?.position ?? -1) + 1;
  for (const item of items)
    await tx.therapyPlanItem.create({
      data: encryptPlan({
        ...pair,
        rubric: item.rubric,
        text: item.text,
        sourceAddress: item.sourceAddress ?? null,
        status: 'active',
        position: position++,
        phaseId,
        createdAt: builtAt,
        updatedAt: builtAt,
      }),
    });
}

/**
 * «Другой путь или дата»: старый путь уходит вместе с пунктами, которые создала его сборка и никто не трогал.
 * Путь, который правили, вели или показали клиенту, не заменяется — 409.
 */
export async function dropBuiltPath(tx: Tx, pair: Pair): Promise<void> {
  const path = await tx.therapyPath.findFirst({ where: { ...pair } });
  if (!path) return;
  const view = await pathView(tx, path);
  if (!view.replaceable) throw new ConflictException('Path already in work');

  const rows = await tx.therapyPlanItem.findMany({
    where: { ...pair },
    select: { id: true, taskId: true, createdAt: true, updatedAt: true },
  });
  const built = path.createdAt.getTime();
  const untouched = rows
    .filter(
      (r) =>
        r.taskId == null &&
        r.createdAt.getTime() === built &&
        r.updatedAt.getTime() === built,
    )
    .map((r) => r.id);
  if (untouched.length > 0) {
    // Пункт, названный записью сессии, остаётся: на него ссылается история.
    const notes = await tx.therapistNote.findMany({
      where: { ...pair, planItemIds: { hasSome: untouched } },
      select: { planItemIds: true },
    });
    const noted = new Set(notes.flatMap((n) => n.planItemIds));
    await tx.therapyPlanItem.deleteMany({
      where: { ...pair, id: { in: untouched.filter((id) => !noted.has(id)) } },
    });
  }
  await tx.therapyPath.delete({ where: { id: path.id } });
}
