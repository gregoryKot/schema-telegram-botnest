// Волна В mutation-покрытия (2026-08): getActiveDates объединяет ЧЕТЫРЕ
// источника активности — rating, schemaDiaryEntry, modeDiaryEntry,
// gratitudeDiaryEntry. Пятый, appActivity (визит в приложение), с QA
// 2026-11-03 в серию не идёт: одно открытие сайта давало «серию 1» и
// достижение «Первый шаг». Все существующие тесты getStreakData
// кормили только rating — источники diary/appActivity ни разу не были
// единственным источником данных, поэтому мутант, вырезающий один из них
// из Promise.all/объединения Set, прошёл бы незамеченным.
import { BotAnalyticsService } from './bot.analytics.service';
import { withRatingDays } from '../test-support/rating-days-fake';

const FIXED_DATE = new Date('2025-06-11T12:00:00Z'); // среда, UTC

function emptyPrisma(overrides: Record<string, any> = {}) {
  return {
    user: {
      findUnique: jest.fn().mockResolvedValue({ notifyTimezone: 'UTC' }),
    },
    rating: { findMany: jest.fn().mockResolvedValue([]) },
    appActivity: { findMany: jest.fn().mockResolvedValue([]) },
    userAchievement: {
      findUnique: jest.fn().mockResolvedValue(null),
      createMany: jest.fn(),
    },
    schemaDiaryEntry: { findMany: jest.fn().mockResolvedValue([]) },
    modeDiaryEntry: { findMany: jest.fn().mockResolvedValue([]) },
    gratitudeDiaryEntry: { findMany: jest.fn().mockResolvedValue([]) },
    ...overrides,
  } as any;
}

describe('BotAnalyticsService.getStreakData — каждый источник getActiveDates учитывается по отдельности', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(FIXED_DATE);
  });
  afterEach(() => jest.useRealTimers());

  it('только appActivity (визит, без записей) — день НЕ засчитан, серии нет', async () => {
    const prisma = emptyPrisma({
      appActivity: {
        findMany: jest.fn().mockResolvedValue([{ date: '2025-06-11' }]),
      },
    });
    const svc = new BotAnalyticsService(withRatingDays(prisma));
    const { todayDone, totalDays, currentStreak } = await svc.getStreakData(1n);
    expect(todayDone).toBe(false);
    expect(totalDays).toBe(0);
    expect(currentStreak).toBe(0);
  });

  it('визит без записей не даёт достижения «Первый шаг»', async () => {
    const prisma = emptyPrisma({
      appActivity: {
        findMany: jest.fn().mockResolvedValue([{ date: '2025-06-11' }]),
      },
    });
    const svc = new BotAnalyticsService(withRatingDays(prisma));
    const achievements = await svc.getAchievements(1n);
    expect(achievements.filter((a) => a.earned)).toEqual([]);
  });

  it('только schemaDiaryEntry (createdAt в UTC) — конвертируется в локальную дату и засчитывается', async () => {
    const prisma = emptyPrisma({
      schemaDiaryEntry: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ createdAt: new Date('2025-06-11T08:00:00Z') }]),
      },
    });
    const svc = new BotAnalyticsService(withRatingDays(prisma));
    const { todayDone } = await svc.getStreakData(1n);
    expect(todayDone).toBe(true);
  });

  it('только modeDiaryEntry — тоже отдельный источник, а не потерянная ветка', async () => {
    const prisma = emptyPrisma({
      modeDiaryEntry: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ createdAt: new Date('2025-06-11T08:00:00Z') }]),
      },
    });
    const svc = new BotAnalyticsService(withRatingDays(prisma));
    const { todayDone } = await svc.getStreakData(1n);
    expect(todayDone).toBe(true);
  });

  it('только gratitudeDiaryEntry — тоже отдельный источник', async () => {
    const prisma = emptyPrisma({
      gratitudeDiaryEntry: {
        findMany: jest.fn().mockResolvedValue([{ date: '2025-06-11' }]),
      },
    });
    const svc = new BotAnalyticsService(withRatingDays(prisma));
    const { todayDone } = await svc.getStreakData(1n);
    expect(todayDone).toBe(true);
  });

  it('все 4 источника на разные дни объединяются в один Set без потерь (totalDays = 4)', async () => {
    const prisma = emptyPrisma({
      rating: {
        findMany: jest.fn().mockResolvedValue([{ date: '2025-06-11' }]),
      },
      appActivity: {
        findMany: jest.fn().mockResolvedValue([{ date: '2025-06-10' }]),
      },
      schemaDiaryEntry: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ createdAt: new Date('2025-06-09T08:00:00Z') }]),
      },
      modeDiaryEntry: {
        findMany: jest
          .fn()
          .mockResolvedValue([{ createdAt: new Date('2025-06-08T08:00:00Z') }]),
      },
      gratitudeDiaryEntry: {
        findMany: jest.fn().mockResolvedValue([{ date: '2025-06-07' }]),
      },
    });
    const svc = new BotAnalyticsService(withRatingDays(prisma));
    const { totalDays } = await svc.getStreakData(1n);
    expect(totalDays).toBe(4);
  });

  it('одна и та же дата из двух источников не задваивается (Set, не массив)', async () => {
    const prisma = emptyPrisma({
      rating: {
        findMany: jest.fn().mockResolvedValue([{ date: '2025-06-11' }]),
      },
      gratitudeDiaryEntry: {
        findMany: jest.fn().mockResolvedValue([{ date: '2025-06-11' }]),
      },
    });
    const svc = new BotAnalyticsService(withRatingDays(prisma));
    const { totalDays } = await svc.getStreakData(1n);
    expect(totalDays).toBe(1);
  });

  // Одно правило серии для бота и приложения: напоминание и «С возвращением»
  // считают те же дни, что профиль, и серия жива, пока не кончился день.
  it('getConsecutiveDays бота: дневник засчитан, сегодня без записей серию не рвёт', async () => {
    const prisma = emptyPrisma({
      rating: {
        findMany: jest.fn().mockResolvedValue([{ date: '2025-06-10' }]),
      },
      gratitudeDiaryEntry: {
        findMany: jest.fn().mockResolvedValue([{ date: '2025-06-09' }]),
      },
      appActivity: {
        findMany: jest.fn().mockResolvedValue([{ date: '2025-06-08' }]),
      },
    });
    const svc = new BotAnalyticsService(withRatingDays(prisma));
    expect(await svc.getConsecutiveDays(1n)).toBe(2);
    expect((await svc.getStreakData(1n)).currentStreak).toBe(2);
  });
});
