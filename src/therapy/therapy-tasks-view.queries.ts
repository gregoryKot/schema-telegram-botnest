import { PrismaService } from '../prisma/prisma.service';

/** Потолки выдачи: открытых и закрытых заданий одного клиента. */
export const OPEN_TASKS_LIMIT = 200;
export const CLOSED_TASKS_LIMIT = 100;

/** Открытые и свежие закрытые задания от этого терапевта, новые первыми. */
export async function assignedTasks(
  prisma: PrismaService,
  therapistId: bigint,
  clientId: bigint,
) {
  const where = { userId: clientId, assignedBy: therapistId };
  const orderBy = { createdAt: 'desc' } as const;
  const [open, closed] = await Promise.all([
    prisma.userTask.findMany({
      where: { ...where, done: null },
      orderBy,
      take: OPEN_TASKS_LIMIT,
    }),
    prisma.userTask.findMany({
      where: { ...where, done: { not: null } },
      // свежие по закрытию: давнее, но только что закрытое, не выпадает
      orderBy: { completedAt: 'desc' },
      take: CLOSED_TASKS_LIMIT,
    }),
  ]);
  return [...open, ...closed].sort(
    (a, b) => b.createdAt.getTime() - a.createdAt.getTime(),
  );
}
