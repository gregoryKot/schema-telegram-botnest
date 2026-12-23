// Текущая серия читает окно, а не всю историю: число то же, что по полной
// истории, при разрыве, серии длиннее окна и записи около полуночи.
import { PrismaService } from '../prisma/prisma.service';
import {
  ActivityStreakMetrics,
  STREAK_WINDOW_DAYS,
  currentStreak,
  shiftDay,
} from './bot.activity-streak';

const TZ = 'Europe/Moscow';
const NOW = new Date('2026-03-10T21:30:00Z'); // в Москве уже 11 марта
const TODAY = '2026-03-11';

function make(ratingDays: string[], schema: Date[] = []) {
  const after = <T>(rows: T[], key: (r: T) => unknown, from?: unknown) =>
    rows.filter((r) => !from || (key(r) as string) >= (from as string));
  const prisma = {
    rating: {
      groupBy: jest.fn(({ where }: { where: { date?: { gte: string } } }) =>
        Promise.resolve(
          after(ratingDays, (d) => d, where.date?.gte).map((date) => ({
            date,
          })),
        ),
      ),
    },
    schemaDiaryEntry: {
      findMany: jest.fn(({ where }: { where: { createdAt?: { gte: Date } } }) =>
        Promise.resolve(
          after(schema, (d) => d, where.createdAt?.gte).map((createdAt) => ({
            createdAt,
          })),
        ),
      ),
    },
    modeDiaryEntry: { findMany: jest.fn().mockResolvedValue([]) },
    gratitudeDiaryEntry: { findMany: jest.fn().mockResolvedValue([]) },
  };
  return {
    prisma,
    streak: new ActivityStreakMetrics(prisma as unknown as PrismaService),
  };
}

const daysBack = (n: number, from = TODAY) =>
  Array.from({ length: n }, (_, i) => shiftDay(from, -i));

describe('getCurrentStreak — окно вместо всей истории', () => {
  beforeEach(() => jest.useFakeTimers().setSystemTime(NOW));
  afterEach(() => jest.useRealTimers());

  it.each([
    0,
    1,
    STREAK_WINDOW_DAYS - 2,
    STREAK_WINDOW_DAYS - 1,
    STREAK_WINDOW_DAYS,
    STREAK_WINDOW_DAYS + 1,
    STREAK_WINDOW_DAYS * 4 + 3,
  ])('серия %i дней — как по полной истории', async (n) => {
    for (const end of [TODAY, shiftDay(TODAY, -1)]) {
      const days = [...daysBack(n, end), '2020-01-01'];
      const { streak } = make(days);
      expect(await streak.getCurrentStreak(1n, TZ)).toBe(
        currentStreak(new Set(days), TODAY),
      );
    }
  });

  it('короткая серия — одно чтение, и только с начала окна', async () => {
    const { streak, prisma } = make(daysBack(3));
    expect(await streak.getCurrentStreak(1n, TZ)).toBe(3);
    expect(prisma.rating.groupBy).toHaveBeenCalledTimes(1);
    expect(prisma.rating.groupBy.mock.calls[0][0].where.date?.gte).toBe(
      shiftDay(TODAY, -STREAK_WINDOW_DAYS),
    );
  });

  it('запись после местной полуночи — день пользователя, а не UTC', async () => {
    const { streak } = make([shiftDay(TODAY, -1)], [NOW]);
    expect(await streak.getCurrentStreak(1n, TZ)).toBe(2);
  });
});
