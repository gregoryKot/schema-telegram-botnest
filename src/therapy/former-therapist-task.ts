import { PrismaService } from '../prisma/prisma.service';
import { cancelTaskAssigned } from '../notification/cancel-task-assigned';

async function hasEndedNoLive(
  prisma: PrismaService,
  clientId: bigint,
  therapistId: bigint,
): Promise<boolean> {
  const [live, ended] = await Promise.all([
    prisma.therapyRelation.count({
      where: { clientId, therapistId, status: { in: ['active', 'pending'] } },
    }),
    prisma.therapyRelation.count({
      where: { clientId, therapistId, status: 'ended' },
    }),
  ]);
  return live === 0 && ended > 0;
}

/** Терапевты, чьи задания клиент вправе стереть: id → true. */
export async function formerTherapistIds(
  prisma: PrismaService,
  clientId: bigint,
  assignedBy: (bigint | null)[],
): Promise<Set<bigint>> {
  const ids = [...new Set(assignedBy.filter((x): x is bigint => x !== null))];
  const ok = await Promise.all(
    ids.map((id) => hasEndedNoLive(prisma, clientId, id)),
  );
  return new Set(ids.filter((_, i) => ok[i]));
}

/** Клиент стирает задание бывшего терапевта (К5 #1973); false — чужое, своё или связь жива. */
export async function removeFormerTherapistTask(
  prisma: PrismaService,
  clientId: bigint,
  taskId: number,
): Promise<boolean> {
  const task = await prisma.userTask.findFirst({
    where: { id: taskId, userId: clientId },
    select: { assignedBy: true },
  });
  if (task?.assignedBy == null) return false;
  if (!(await hasEndedNoLive(prisma, clientId, task.assignedBy))) return false;
  return prisma.$transaction(async (tx) => {
    const { count } = await tx.userTask.deleteMany({
      where: { id: taskId, userId: clientId },
    });
    if (count === 0) return false;
    await cancelTaskAssigned(tx, clientId, taskId); // №31
    return true;
  });
}

/** id заданий клиента, которые он вправе стереть: от терапевта с закончившейся связью. */
export async function removableTaskIds(
  prisma: PrismaService,
  clientId: bigint,
): Promise<number[]> {
  const tasks = await prisma.userTask.findMany({
    where: { userId: clientId },
    select: { id: true, assignedBy: true },
  });
  const former = await formerTherapistIds(
    prisma,
    clientId,
    tasks.map((t) => t.assignedBy),
  );
  return tasks
    .filter((t) => t.assignedBy !== null && former.has(t.assignedBy))
    .map((t) => t.id);
}
