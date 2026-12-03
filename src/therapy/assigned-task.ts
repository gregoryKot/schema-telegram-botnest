import { PrismaService } from '../prisma/prisma.service';
import { activeRelationWhere } from './relation-where';

// Действия терапевта над заданием, которое он назначил (QA-проход 2026-10-26:
// задание нельзя было удалить ни в интерфейсе, ни в API, а задание
// офлайн-клиента — закрыть: выполнить его в приложении некому).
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
  // Выдача ставит пункту плана только taskId (статус не трогает), поэтому
  // «как до выдачи» — снять taskId; то же делает SetNull, здесь это явно и
  // в одной транзакции с удалением.
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.userTask.deleteMany({
      where: { id: taskId, assignedBy: therapistId, userId: owner },
    });
    if (count > 0)
      await tx.therapyPlanItem.updateMany({
        where: { taskId, therapistId },
        data: { taskId: null },
      });
    return count > 0;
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
