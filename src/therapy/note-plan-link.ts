import { PrismaService } from '../prisma/prisma.service';
import { requireAffected } from '../utils/require-affected';
import { handOverPlanMarks } from './note-plan-handover';

/** Удаление записи сессии: переведённый ею пункт возвращается в «planned», созданный из техники —
 * удаляется, пока он «в работе» и не выдан заданием; отмеченные другими записями остаются. */
export async function deleteNoteRevertingPlan(
  prisma: PrismaService,
  therapistId: bigint,
  note: { id: number; clientId: bigint },
): Promise<void> {
  await prisma.$transaction(async (tx) => {
    const row = await tx.therapistNote.findFirst({
      where: { id: note.id, therapistId },
      select: { activatedPlanItemIds: true, createdPlanItemIds: true },
    });
    await requireAffected(
      tx.therapistNote.deleteMany({ where: { id: note.id, therapistId } }),
    );
    const activated = row?.activatedPlanItemIds ?? [];
    const created = row?.createdPlanItemIds ?? [];
    if (activated.length + created.length === 0) return;
    const pair = { therapistId, clientId: note.clientId };
    const marked = await handOverPlanMarks(tx, pair, activated, created);
    const free = (ids: number[]) => ids.filter((id) => !marked.has(id));
    const active = (ids: number[]) => ({
      id: { in: ids },
      ...pair,
      status: 'active',
    });
    if (free(activated).length > 0)
      await tx.therapyPlanItem.updateMany({
        where: active(free(activated)),
        data: { status: 'planned' },
      });
    if (free(created).length > 0)
      await tx.therapyPlanItem.deleteMany({
        where: { ...active(free(created)), taskId: null },
      });
  });
}
