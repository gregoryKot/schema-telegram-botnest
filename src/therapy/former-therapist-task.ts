import { PrismaService } from '../prisma/prisma.service';

// Задания бывшего терапевта остаются у клиента историей (решение владельца
// 2026-10-22), но клиент может стереть любое из них насовсем (К5 #1973).
// Бывший = есть завершённая связь с этим терапевтом и нет живой (active/pending):
// у текущего терапевта задание клиент не стирает, его снимает терапевт.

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

/** Клиент стирает задание бывшего терапевта. false — чужое, своё или связь жива. */
export async function removeFormerTherapistTask(
  prisma: PrismaService,
  clientId: bigint,
  taskId: number,
): Promise<boolean> {
  const task = await prisma.userTask.findFirst({
    where: { id: taskId, userId: clientId },
    select: { assignedBy: true },
  });
  if (!task || task.assignedBy === null) return false;
  if (!(await hasEndedNoLive(prisma, clientId, task.assignedBy))) return false;
  const { count } = await prisma.userTask.deleteMany({
    where: { id: taskId, userId: clientId },
  });
  return count > 0;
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
