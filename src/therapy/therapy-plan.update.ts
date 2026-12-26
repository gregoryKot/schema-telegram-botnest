import { PrismaService } from '../prisma/prisma.service';
import { forgetCreatedPlanItem } from './note-plan-forget';
import { keepDoneDate } from './therapy-plan.keep-date';
import { encryptPlan } from './therapy-plan.view';
import type { PlanItemPatch } from './therapy-plan.service';

/**
 * Запись правки пункта. Человек поменял текст, рубрику, фазу или статус — пункт перестаёт
 * числиться «созданным записью», и удаление записи его не сотрёт.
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
  const edited =
    [patch.text, patch.rubric, patch.phaseId].some((v) => v !== undefined) ||
    (patch.status !== undefined && patch.status !== item.status);
  return prisma.$transaction(async (tx) => {
    if (edited)
      await forgetCreatedPlanItem(tx, therapistId, item.clientId, item.id);
    return tx.therapyPlanItem.update({
      where: { id: item.id },
      data,
      include: { task: { select: { done: true } } },
    });
  });
}
