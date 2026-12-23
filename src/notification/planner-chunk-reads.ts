// Чтения ночного обхода пакетом: каждый набор читается один раз на пачку людей
// и только когда впервые понадобился. Записи (захват дня, замены под локом)
// остаются поштучными. Не прочитался пакет — человека читают по одному
// (`alone`), ошибка одного не уносит пачку.
import { Logger } from '@nestjs/common';
import type { PrismaService } from '../prisma/prisma.service';
import {
  daysSinceDate,
  lowStreakDates,
  lowStreakOf,
  recentFillDates,
} from '../bot/rating-days';
import { STREAK_WINDOW_DAYS } from '../bot/bot.activity-streak';
import { activeDates } from '../bot/active-dates';
import { currentStreak, shiftDay } from '../bot/streak-days';
import { localDate, localMidnightUTC } from '../utils/tz';
import { addDaysLocal, localDateString, nextSendAt } from './notification.time';
import { LOW_NEED, type ChunkUser, type PlannerReads } from './planner-reads';

const logger = new Logger('PlannerChunkReads');

/** Набор пачки: читается раз, при сбое — null (дальше поштучно). */
function once<T>(load: () => Promise<T>): () => Promise<T | null> {
  let promise: Promise<T | null> | undefined;
  return () =>
    (promise ??= load().catch((e: unknown) => {
      logger.warn(`пакетное чтение не удалось: ${(e as Error).message}`);
      return null;
    }));
}

async function from<D, R>(
  data: () => Promise<D | null>,
  pick: (d: D) => R | Promise<R>,
  alone: () => Promise<R>,
): Promise<R> {
  const loaded = await data();
  return loaded === null ? alone() : pick(loaded);
}

function byUser<T extends { userId: bigint }>(rows: T[]): Map<bigint, T[]> {
  const map = new Map<bigint, T[]>();
  for (const row of rows) {
    const list = map.get(row.userId);
    if (list) list.push(row);
    else map.set(row.userId, [row]);
  }
  return map;
}

export function chunkReads(
  prisma: PrismaService,
  users: ChunkUser[],
  now: Date,
  alone: PlannerReads,
): PlannerReads {
  const ids = users.map((u) => u.id);
  const userId = { in: ids };
  const tzOf = new Map(users.map((u) => [u.id, u.notifyTimezone]));
  // Человек с битым поясом не участвует в границах выборки: упадёт сам.
  const each = (f: (u: ChunkUser) => string[], list = users) =>
    list.flatMap((u) => {
      try {
        return f(u);
      } catch {
        return [];
      }
    });
  const earliest = (days: string[]) => days.sort()[0];

  const reminders = once(async () => {
    const rows = await prisma.scheduledNotification.groupBy({
      by: ['userId'],
      where: { userId, type: 'reminder', sentAt: { not: null } },
      _max: { sentAt: true },
    });
    return new Map(rows.map((r) => [r.userId, r._max.sentAt]));
  });
  const lastFill = once(async () => {
    const rows = await prisma.rating.groupBy({
      by: ['userId'],
      where: { userId },
      _max: { date: true },
    });
    return new Map(rows.map((r) => [r.userId, r._max.date]));
  });
  const fillDays = (since?: string) =>
    prisma.rating.groupBy({
      by: ['userId', 'date'],
      where: { userId, ...(since && { date: { gte: since } }) },
    });
  const week = once(async () => {
    const since = earliest(each((u) => recentFillDates(u.notifyTimezone, 7)));
    return byUser(await fillDays(since));
  });
  const allDays = once(async () => byUser(await fillDays()));
  const streakSince = (tz: string) =>
    shiftDay(localDate(tz), -STREAK_WINDOW_DAYS);
  const activity = once(async () => {
    const since = earliest(each((u) => [streakSince(u.notifyTimezone)]));
    // Пояса западнее UTC-12 не бывает: сутки запаса накрывают любую полночь.
    const createdAt = { gte: localMidnightUTC(shiftDay(since, -1), 'UTC') };
    const select = { userId: true, createdAt: true };
    const [ratings, schema, mode, gratitude] = await Promise.all([
      fillDays(since),
      prisma.schemaDiaryEntry.findMany({
        where: { userId, createdAt },
        select,
      }),
      prisma.modeDiaryEntry.findMany({ where: { userId, createdAt }, select }),
      prisma.gratitudeDiaryEntry.findMany({
        where: { userId, date: { gte: since } },
        select: { userId: true, date: true },
      }),
    ]);
    return {
      ratings: byUser(ratings),
      schema: byUser(schema),
      mode: byUser(mode),
      gratitude: byUser(gratitude),
    };
  });
  const pending = once(async () => {
    const rows = await prisma.scheduledNotification.findMany({
      where: {
        userId,
        type: { in: ['welcome_back', 'value_recap'] },
        sentAt: null,
        cancelledAt: null,
      },
      select: { userId: true, type: true },
    });
    return new Set(rows.map((r) => `${r.userId}:${r.type}`));
  });
  const plans = once(async () => {
    // День вопроса о плане — перед днём плана (шапка планировщика).
    const days = each((u) => {
      const sendAt = nextSendAt(u.notifyLocalHour, u.notifyTimezone, now);
      return [addDaysLocal(localDateString(u.notifyTimezone, sendAt), -1)];
    });
    const rows = await prisma.practicePlan.findMany({
      where: { userId, scheduledDate: { in: [...new Set(days)] }, done: null },
      select: { userId: true, scheduledDate: true },
    });
    return new Set(rows.map((r) => `${r.userId}:${r.scheduledDate}`));
  });
  const recentRatings = once(async () => {
    const pushed = users.filter((u) => u.hasPush);
    const since = earliest(
      each((u) => lowStreakDates(u.notifyTimezone, LOW_NEED.days), pushed),
    );
    const rows = await prisma.rating.findMany({
      where: {
        userId: { in: pushed.map((u) => u.id) },
        date: { gte: since },
      },
      select: { userId: true, date: true, needId: true, value: true },
    });
    return byUser(rows);
  });

  return {
    lastReminderSentAt: (id) =>
      from(
        reminders,
        (m) => m.get(id) ?? null,
        () => alone.lastReminderSentAt(id),
      ),
    daysSinceLastFill: (id, tz) =>
      from(
        lastFill,
        (m) => {
          const last = m.get(id);
          return last ? daysSinceDate(tz ?? tzOf.get(id)!, last) : -1;
        },
        () => alone.daysSinceLastFill(id, tz),
      ),
    fillDaysInLast: (id, days) =>
      from(
        week,
        (m) => {
          const dates = new Set(recentFillDates(tzOf.get(id)!, days));
          return (m.get(id) ?? []).filter((r) => dates.has(r.date)).length;
        },
        () => alone.fillDaysInLast(id, days),
      ),
    currentStreak: (id, tz) =>
      from(
        activity,
        (a) => {
          const since = streakSince(tz);
          const midnight = localMidnightUTC(since, tz);
          const day = (r: { date: string }) => r.date >= since;
          const moment = (r: { createdAt: Date }) => r.createdAt >= midnight;
          const dates = activeDates(
            tz,
            (a.ratings.get(id) ?? []).filter(day),
            (a.schema.get(id) ?? []).filter(moment),
            (a.mode.get(id) ?? []).filter(moment),
            (a.gratitude.get(id) ?? []).filter(day),
          );
          const streak = currentStreak(dates, localDate(tz));
          // Серия длиннее окна — дочитывает поштучный путь.
          return streak < STREAK_WINDOW_DAYS - 1
            ? streak
            : alone.currentStreak(id, tz);
        },
        () => alone.currentStreak(id, tz),
      ),
    hasPending: (id, type) =>
      type === 'welcome_back' || type === 'value_recap'
        ? from(
            pending,
            (s) => s.has(`${id}:${type}`),
            () => alone.hasPending(id, type),
          )
        : alone.hasPending(id, type),
    totalDaysFilled: (id) =>
      from(
        allDays,
        (m) => m.get(id)?.length ?? 0,
        () => alone.totalDaysFilled(id),
      ),
    hasMissedPlans: (id, day) =>
      from(
        plans,
        (s) => s.has(`${id}:${day}`),
        () => alone.hasMissedPlans(id, day),
      ),
    lowStreakNeeds: (id, tz) =>
      from(
        recentRatings,
        (m) => {
          const dates = new Set(lowStreakDates(tz, LOW_NEED.days));
          const rows = (m.get(id) ?? []).filter((r) => dates.has(r.date));
          return lowStreakOf(rows, LOW_NEED.threshold, LOW_NEED.days);
        },
        () => alone.lowStreakNeeds(id, tz),
      ),
  };
}
