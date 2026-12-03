import { Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { streakProgress } from './streak-progress';
import {
  STREAK_TASK_TYPES,
  streakExpired,
  tracksStreakProgress,
} from './streak-window';

// Статус задания-серии из записей клиента в обе стороны: запись добавлена —
// набранная серия закрывается «выполнено»; запись удалена — недобранная снова
// открыта (№31). Пересчёт из источника, не декремент (№4). Серия с вышедшим
// сроком — итог: удаление его не переписывает. Пояс клиента читается лениво.

const logger = new Logger('StreakSync');
type Tz = () => Promise<string>;

export async function closeFilledStreaks(
  prisma: PrismaService,
  userId: bigint,
  tz: Tz,
): Promise<void> {
  const tasks = await prisma.userTask.findMany({
    where: { userId, done: null, type: { in: [...STREAK_TASK_TYPES] } },
  });
  if (tasks.length === 0) return;
  const now = new Date();
  const zone = await tz();
  await Promise.all(
    tasks.map(async (t) => {
      const days = await streakProgress(prisma, userId, t, zone);
      if (days < (t.targetDays ?? 7)) return;
      await prisma.userTask.update({
        where: { id: t.id },
        data: { done: true, completedAt: now },
      });
    }),
  );
}

/** Живые (срок не вышел) серии «выполнено» и их прогресс по записям. */
async function liveDoneStreaks(
  prisma: PrismaService,
  userId: bigint,
  zone: string,
) {
  const tasks = await prisma.userTask.findMany({
    where: { userId, done: true, type: { in: [...STREAK_TASK_TYPES] } },
  });
  const now = new Date();
  // Окно — как у открытой серии: у закрытой оно обрезано днём закрытия.
  const live = tasks
    .map((t) => ({ ...t, completedAt: null }))
    .filter((t) => tracksStreakProgress(t) && !streakExpired(t, zone, now));
  const days = await Promise.all(
    live.map((t) => streakProgress(prisma, userId, t, zone)),
  );
  return live.map((t, i) => ({
    id: t.id,
    full: days[i] >= (t.targetDays ?? 0),
  }));
}

/**
 * Удаляет запись и открывает серии, которые до удаления были набраны, а после
 * — нет. Закрытая руками недобранная серия не трогается. Сбой пересчёта
 * удаление не откатывает — только лог.
 */
export async function removeWithStreakRecount(
  prisma: PrismaService,
  userId: bigint,
  tz: Tz,
  remove: () => Promise<unknown>,
): Promise<void> {
  let zone = '';
  let wasFull = new Set<number>();
  try {
    zone = await tz();
    const before = await liveDoneStreaks(prisma, userId, zone);
    wasFull = new Set(before.filter((t) => t.full).map((t) => t.id));
  } catch (err) {
    logger.error('removeWithStreakRecount: снимок до удаления', err);
  }
  await remove();
  if (wasFull.size === 0) return;
  try {
    const after = await liveDoneStreaks(prisma, userId, zone);
    const broken = after.filter((t) => wasFull.has(t.id) && !t.full);
    // Только по ещё «выполнено», как streak-expire.ts по ещё открытому.
    await Promise.all(
      broken.map((t) =>
        prisma.userTask.updateMany({
          where: { id: t.id, done: true },
          data: { done: null, completedAt: null },
        }),
      ),
    );
  } catch (err) {
    logger.error('removeWithStreakRecount failed', err);
  }
}
