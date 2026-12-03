import type { Prisma } from '@prisma/client';
import { cancelledNow, decryptPayload } from './notification-payload.crypto';

/** Удаление задания снимает стоящее о нём `task_assigned` (№31); отправку
 *  сверяет и isTherapistTaskLive — это для строк, взятых очередью раньше. payload
 *  зашифрован, поэтому taskId сверяется после расшифровки. */
export async function cancelTaskAssigned(
  tx: Prisma.TransactionClient,
  userId: bigint,
  taskId: number,
): Promise<void> {
  const rows = await tx.scheduledNotification.findMany({
    where: { userId, type: 'task_assigned', sentAt: null, cancelledAt: null },
    select: { id: true, payload: true },
  });
  const ids = rows
    .filter(
      (r) =>
        (decryptPayload(r.payload) as { taskId?: unknown } | null)?.taskId ===
        taskId,
    )
    .map((r) => r.id);
  if (ids.length > 0)
    await tx.scheduledNotification.updateMany({
      where: { id: { in: ids }, sentAt: null, cancelledAt: null },
      data: cancelledNow(),
    });
}
