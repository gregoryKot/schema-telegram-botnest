import { PrismaService } from '../prisma/prisma.service';
import { requireAffected } from '../utils/require-affected';

type Tx = Pick<PrismaService, 'therapistNote' | 'therapyPlanItem'>;

/** Удаление записи сессии: пункты, которые она перевела в «в работе», возвращаются в «planned» — кроме отмеченных в другой записи пары. */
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
      select: { planItemIds: true },
    });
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
      ],
    },
    select: { id: true, planItemIds: true, activatedPlanItemIds: true },
  });
  for (const n of notes)
    await tx.therapistNote.update({
      where: { id: n.id },
      data: {
        planItemIds: n.planItemIds.filter((x) => x !== itemId),
        activatedPlanItemIds: n.activatedPlanItemIds.filter(
          (x) => x !== itemId,
        ),
      },
    });
}
