import { PrismaService } from '../prisma/prisma.service';
import { streakProgress } from './streak-progress';
import {
  StreakTaskLike,
  streakExpired,
  tracksStreakProgress,
} from './streak-window';

// Ленивое закрытие задания-серии: срок вышел по календарю клиента — задание
// закрывается «не вышло» (done = false) при первом чтении. Читают задания
// двое: клиент (/tasks, TherapyTasksService.getTasks) и психолог (обзор и
// карточка клиента, therapy-tasks-view.service.ts). До хвоста волны 3 закрывал
// только клиент: психолог видел просроченное открытым, пока клиент не откроет
// «Задания». Код один на оба входа — копия разошлась бы (правило №4).
//
// Запись — только по ещё открытому (`done: null`): клиент и психолог могут
// прочитать одновременно, и отметка «выполнено», пришедшая между чтением и
// записью, не перетирается в «не вышло».

/** Задание открыто — отметки нет. По типу done: null, но строка, созданная
 * мимо дефолта колонки (фейковая Prisma в e2e), приходит с undefined —
 * строгое `=== null` прятало все задания (#1030, CI). */
export const isOpenTask = (t: { done?: boolean | null }): boolean =>
  typeof t.done !== 'boolean';

export interface ExpirableTask extends StreakTaskLike {
  id: number;
  userId: bigint;
  type: string;
  done: boolean | null;
}

/**
 * Закрывает просроченные серии в БД; возвращает строки уже с закрытием.
 * Без пояса (виртуальный клиент: своих отметок и календаря нет) — как есть.
 */
export async function closeExpiredStreaks<T extends ExpirableTask>(
  prisma: PrismaService,
  tasks: T[],
  tz: string | undefined,
  now: Date,
): Promise<T[]> {
  if (!tz) return tasks;
  const expiredTasks = tasks.filter(
    (t) => isOpenTask(t) && streakExpired(t, tz, now),
  );
  if (expiredTasks.length === 0) return tasks;
  // Фоновый checkStreakTasks мог упасть: перед «не вышло» пересчитываем
  // прогресс — набранная серия закрывается «выполнено».
  const outcome = new Map<number, boolean>();
  await Promise.all(
    expiredTasks.map(async (t) => {
      const full =
        tracksStreakProgress({
          type: t.type,
          targetDays: t.targetDays ?? null,
        }) &&
        (await streakProgress(prisma, t.userId, t, tz)) >= (t.targetDays ?? 0);
      outcome.set(t.id, full);
      await prisma.userTask.updateMany({
        where: { id: t.id, done: null },
        data: { done: full, completedAt: now },
      });
    }),
  );
  return tasks.map((t) =>
    outcome.has(t.id)
      ? { ...t, done: outcome.get(t.id) as boolean, completedAt: now }
      : t,
  );
}
