import type { PrismaService } from '../prisma/prisma.service';

// «Новое задание / просьба пройти тест от терапевта» живёт в очереди, пока её
// держат тихие часы. Разрыв связи очередь не чистит, поэтому актуальность
// проверяется перед отправкой — одно место на все пути разрыва.
export const THERAPIST_TASK_NOTIFY_TYPES: readonly string[] = [
  'task_assigned',
  'ysq_requested',
];

export async function isTherapistTaskLive(
  prisma: PrismaService,
  userId: bigint,
  payload: unknown,
): Promise<boolean> {
  const taskId = (payload as { taskId?: unknown } | null)?.taskId;
  if (typeof taskId === 'number') {
    const task = await prisma.userTask.findFirst({
      where: { id: taskId, userId, done: null },
      select: { assignedBy: true },
    });
    if (!task) return false;
    if (task.assignedBy == null) return true;
    return (
      (await prisma.therapyRelation.count({
        where: {
          therapistId: task.assignedBy,
          clientId: userId,
          status: 'active',
        },
      })) > 0
    );
  }
  return (
    (await prisma.therapyRelation.count({
      where: { clientId: userId, status: 'active' },
    })) > 0
  );
}
