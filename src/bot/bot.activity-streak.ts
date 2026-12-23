import { PrismaService } from '../prisma/prisma.service';
import { localDate, localMidnightUTC } from '../utils/tz';
import { userTimezone } from './user-tz';
import { upsertAppActivity } from './app-activity';
import { currentStreak, longestStreak, shiftDay } from './streak-days';

export { currentStreak, longestStreak, shiftDay };

// Серия и активные дни — одно правило для бота, сайта и мини-аппа (QA
// 2026-11-03). Активный день — день хоть одной записи о себе: оценки трекера,
// записи дневников схем, режимов (в том числе разбор «Что случилось») и
// благодарности. Ровно то, что показывают «Записи» сайта.
//
// Открытие приложения (AppActivity) активностью НЕ считается. До QA оно
// считалось: сайт и мини-апп пишут визит на старте, и человек без единой
// записи получал «серию 1» и достижение «Первый шаг — первая запись в
// дневнике». Визиты остаются в AppActivity для удержания в /stats.
//
// Серия «жива», пока не кончился день: если сегодня записей ещё нет, счёт идёт
// со вчера. Бот (напоминания, вехи, «С возвращением») раньше считал только
// оценки и обнулял серию до первой оценки дня — строка «🔥 Серия» в
// напоминании, которое и приходит до оценки, поэтому не показывалась никогда.
// Вынесено из BotAnalyticsService (правило №10); публичный API — фасад
// bot.analytics.service.ts.

/** Первое окно чтения текущей серии, дней; не хватило — вчетверо шире. */
export const STREAK_WINDOW_DAYS = 40;

export class ActivityStreakMetrics {
  constructor(private readonly prisma: PrismaService) {}

  /**
   * Дни с записями о себе (см. шапку файла) — в поясе юзера. `since` — читать
   * только с этого дня; без него — вся история (рекорд и всего дней).
   */
  async getActiveDates(
    userId: bigint,
    tzArg?: string,
    since?: string,
  ): Promise<Set<string>> {
    const tz = tzArg ?? (await userTimezone(this.prisma, userId));
    const day = since ? { date: { gte: since } } : {};
    const moment = since
      ? { createdAt: { gte: localMidnightUTC(since, tz) } }
      : {};
    const [ratings, schema, mode, gratitude] = await Promise.all([
      // groupBy, а не distinct: дни сворачивает база, а не клиент Prisma
      this.prisma.rating.groupBy({ by: ['date'], where: { userId, ...day } }),
      this.prisma.schemaDiaryEntry.findMany({
        where: { userId, ...moment },
        select: { createdAt: true },
      }),
      this.prisma.modeDiaryEntry.findMany({
        where: { userId, ...moment },
        select: { createdAt: true },
      }),
      this.prisma.gratitudeDiaryEntry.findMany({
        where: { userId, ...day },
        select: { date: true },
      }),
    ]);
    const set = new Set<string>();
    for (const r of ratings) set.add(r.date);
    for (const e of schema) set.add(localDate(tz, e.createdAt));
    for (const e of mode) set.add(localDate(tz, e.createdAt));
    for (const e of gratitude) set.add(e.date);
    return set;
  }

  /** Визит в приложение — для удержания в /stats; в серию не идёт. */
  async recordActivity(userId: bigint): Promise<{ ok: boolean }> {
    await upsertAppActivity(this.prisma, userId, 'app');
    return { ok: true };
  }

  /** Текущая серия для бота (напоминания, вехи, «С возвращением»). */
  async getCurrentStreak(userId: bigint, tzArg?: string): Promise<number> {
    const tz = tzArg ?? (await userTimezone(this.prisma, userId));
    const today = localDate(tz);
    for (let span = STREAK_WINDOW_DAYS; ; span *= 4) {
      const since = shiftDay(today, -span);
      const dates = await this.getActiveDates(userId, tz, since);
      const streak = currentStreak(dates, today);
      // Серия оборвалась внутри окна — дальше в прошлое читать незачем
      if (streak < span - 1) return streak;
    }
  }

  async getStreakData(userId: bigint): Promise<{
    currentStreak: number;
    longestStreak: number;
    totalDays: number;
    todayDone: boolean;
    weekDots: boolean[];
  }> {
    const tz = await userTimezone(this.prisma, userId);
    const dates = await this.getActiveDates(userId, tz);
    const today = localDate(tz);
    const current = currentStreak(dates, today);

    // week dots — current calendar week Mon–Sun (future days = false)
    const [ty, tm, td] = today.split('-').map(Number);
    const todayDow = (new Date(Date.UTC(ty, tm - 1, td)).getUTCDay() + 6) % 7; // 0=Mon
    const weekDots = Array.from(
      { length: 7 },
      (_, i) => i <= todayDow && dates.has(shiftDay(today, i - todayDow)),
    );

    return {
      currentStreak: current,
      longestStreak: Math.max(longestStreak(dates), current),
      totalDays: dates.size,
      todayDone: dates.has(today),
      weekDots,
    };
  }
}
