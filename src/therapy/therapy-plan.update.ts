import { PrismaService } from '../prisma/prisma.service';
import { forgetPlanItem } from './note-plan-forget';
import { keepDoneDate } from './therapy-plan.keep-date';
import { encryptPlan } from './therapy-plan.view';
import type { PlanItemPatch } from './therapy-plan.service';

/**
 * Запись правки пункта. Человек поменял текст, рубрику, фазу или статус — пункт перестаёт
 * числиться «созданным записью», и удаление записи его не сотрёт; сменил статус — и не откатит.
 */
export async function updatePlanRow(
  prisma: PrismaService,
  therapistId: bigint,
  item: { id: number; clientId: bigint; status: string; updatedAt: Date },
  patch: PlanItemPatch,
) {
  const data = encryptPlan({
    ...(patch.text !== undefined && { text: patch.text }),
    ...(patch.status !== undefined && { status: patch.status }),
    ...(patch.rubric !== undefined && { rubric: patch.rubric }),
    ...(patch.taskId !== undefined && { taskId: patch.taskId }),
    ...(patch.phaseId !== undefined && { phaseId: patch.phaseId }),
    ...keepDoneDate(item, patch),
  });
  const moved = patch.status !== undefined && patch.status !== item.status;
  const edited =
    moved ||
    [patch.text, patch.rubric, patch.phaseId].some((v) => v !== undefined);
  return prisma.$transaction(async (tx) => {
    if (edited)
      await forgetPlanItem(
        tx,
        { therapistId, clientId: item.clientId },
        item.id,
        moved,
      );
    return tx.therapyPlanItem.update({
      where: { id: item.id },
      data,
      include: { task: { select: { done: true } } },
    });
  });
}
