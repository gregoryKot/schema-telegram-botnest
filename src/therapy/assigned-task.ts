import { PrismaService } from '../prisma/prisma.service';
import { activeRelationWhere } from './relation-where';
import { cancelTaskAssigned } from '../notification/cancel-task-assigned';

// Действия терапевта над заданием, которое он назначил: удалить и закрыть
// задание офлайн-клиента (выполнить его в приложении некому).
//
// Граница доступа — та же, что у всего therapy-контура: задание назначено
// ЭТИМ терапевтом (assignedBy) И связь с его владельцем сейчас активна
// (activeRelationWhere, офлайн-клиент — отрицательный userId =
// -TherapyRelation.id). Связь закончилась — открытые задания уже личные цели
// клиента (end-client-relations.ts), терапевт их не трогает. Чужое,
// несуществующее и задание бывшего клиента неразличимы: везде false → 403.

async function ownTaskOwner(
  prisma: PrismaService,
  therapistId: bigint,
  taskId: number,
  offlineOnly: boolean,
): Promise<bigint | null> {
  const task = await prisma.userTask.findFirst({
    where: {
      id: taskId,
      assignedBy: therapistId,
      ...(offlineOnly ? { userId: { lt: 0n } } : {}),
    },
    select: { userId: true },
  });
  if (!task) return null;
  const rel = await prisma.therapyRelation.findFirst({
    where: activeRelationWhere(therapistId, task.userId),
    select: { id: true },
  });
  return rel ? task.userId : null;
}

/** Терапевт удаляет назначенное им задание своему текущему клиенту. */
export async function deleteAssignedTask(
  prisma: PrismaService,
  therapistId: bigint,
  taskId: number,
): Promise<boolean> {
  const owner = await ownTaskOwner(prisma, therapistId, taskId, false);
  if (owner === null) return false;
  // Зеркало выдачи в одной транзакции: пункту плана — снять taskId (статус
  // выдача не трогает), стоящее уведомление о задании — снять (№31).
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.userTask.deleteMany({
      where: { id: taskId, assignedBy: therapistId, userId: owner },
    });
    if (count === 0) return false;
    await tx.therapyPlanItem.updateMany({
      where: { taskId, therapistId },
      data: { taskId: null },
    });
    await cancelTaskAssigned(tx, owner, taskId);
    return true;
  });
}

/**
 * Терапевт отмечает задание офлайн-клиента выполненным (или «не вышло»).
 * Клиенту с аккаунтом — нет: своё задание он закрывает сам, и отметка
 * терапевта поверх неё выдавала бы чужое решение за действие клиента.
 */
export async function completeOfflineTask(
  prisma: PrismaService,
  therapistId: bigint,
  taskId: number,
  done: boolean,
): Promise<boolean> {
  const owner = await ownTaskOwner(prisma, therapistId, taskId, true);
  if (owner === null) return false;
  const { count } = await prisma.userTask.updateMany({
    where: { id: taskId, assignedBy: therapistId, userId: owner },
    data: { done, completedAt: new Date() },
  });
  return count > 0;
}
