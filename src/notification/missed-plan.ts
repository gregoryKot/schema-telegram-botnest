// Вопрос о невыполненном плане (practice_missed, «Вчера был план: как
// получилось?») — о дне перед днём плана (шапка notification.planner.service.ts).
// Обход один, в 00:00 UTC: у Москвы с вечерним часом этот день к обходу уже
// кончился, у Владивостока и соседей (день плана — завтрашний) он ещё идёт —
// вопрос встаёт заранее, и снимает его отметка плана. Обе стороны — под локом
// перепланировки человека (replace-pending.ts): обход перепроверяет план под
// ним (SwapGuard.openPlanDay), отметка снимает уже поставленный вопрос.
import type { Prisma } from '@prisma/client';
import type { PrismaService } from '../prisma/prisma.service';
import { requireFound } from '../utils/require-affected';
import { cancelledNow } from './notification-payload.crypto';
import { addDaysLocal, localDateString } from './notification.time';
import { hasOpenPlan, underRescheduleLock } from './replace-pending';
import type { NotificationType } from './notification.types';

type Db = Pick<PrismaService, '$transaction'>;
type Tx = Prisma.TransactionClient;

/**
 * Снять вопрос «как получилось?» о дне плана, если неотмеченных планов на
 * этот день нет, и напоминание о практике — если нет неотмеченных планов с
 * напоминанием. Вопрос о дне D обход ставит на день D+1 (день плана), по
 * местному дню отправки его и узнаём.
 */
async function releaseDay(tx: Tx, userId: bigint, day: string): Promise<void> {
  const user = await tx.user.findUnique({
    where: { id: userId },
    select: { notifyTimezone: true },
  });
  const tz = user?.notifyTimezone ?? 'Europe/Moscow';
  if (!(await hasOpenPlan(tx, userId, day))) {
    await cancelOnDay(tx, userId, 'practice_missed', addDaysLocal(day, 1), tz);
  }
  const remind = await tx.practicePlan.count({
    where: {
      userId,
      scheduledDate: day,
      done: null,
      reminderUtcHour: { not: null },
    },
  });
  if (remind === 0) await cancelOnDay(tx, userId, 'practice_reminder', day, tz);
}

async function cancelOnDay(
  tx: Tx,
  userId: bigint,
  type: NotificationType,
  day: string,
  tz: string,
): Promise<void> {
  const rows = await tx.scheduledNotification.findMany({
    where: { userId, type, sentAt: null, cancelledAt: null },
    select: { id: true, sendAt: true },
  });
  const ids = rows
    .filter((n) => localDateString(tz, n.sendAt) === day)
    .map((n) => n.id);
  if (ids.length === 0) return;
  await tx.scheduledNotification.updateMany({
    where: { id: { in: ids }, sentAt: null, cancelledAt: null },
    data: cancelledNow(),
  });
}

/** Отметить план и снять то, что о нём уже стоит в очереди. Чужой или несуществующий план — 404. */
export async function checkinPlan(
  prisma: Db,
  userId: bigint,
  id: number,
  done: boolean,
): Promise<void> {
  await underRescheduleLock(prisma, userId, async (tx) => {
    const where = { id, userId };
    const select = { scheduledDate: true };
    const plan = await requireFound(
      tx.practicePlan.findFirst({ where, select }),
    );
    await tx.practicePlan.updateMany({
      where,
      data: { done, checkedAt: new Date() },
    });
    await releaseDay(tx, userId, plan.scheduledDate);
  });
}

/** Удалить план и снять то же, что снимает отметка. Чужой или несуществующий — 404. */
export async function removePlan(
  prisma: Db,
  userId: bigint,
  id: number,
): Promise<void> {
  await underRescheduleLock(prisma, userId, async (tx) => {
    const where = { id, userId };
    const plan = await requireFound(
      tx.practicePlan.findFirst({ where, select: { scheduledDate: true } }),
    );
    await tx.practicePlan.deleteMany({ where });
    await releaseDay(tx, userId, plan.scheduledDate);
  });
}
