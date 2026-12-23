// «Рост» считается по последним 14 дням; полученный однажды, он не пропадает,
// когда окно уходит (аудит 2026-11-29, И3).
import { BotAnalyticsService } from './bot.analytics.service';
import { withRatingDays } from '../test-support/rating-days-fake';

const DAY = 86_400_000;
const START = new Date('2025-06-11T12:00:00Z');
const day = (daysAgo: number) =>
  new Date(START.getTime() - daysAgo * DAY).toISOString().slice(0, 10);

const GROWTH_ROWS = [
  { date: day(0), needId: 'attachment', value: 8 },
  { date: day(1), needId: 'attachment', value: 8 },
  { date: day(8), needId: 'attachment', value: 5 },
  { date: day(9), needId: 'attachment', value: 5 },
];

// Таблица с уникальным ключом (userId, achievementId), как в схеме.
function makePrisma(rows: typeof GROWTH_ROWS) {
  const pinned = new Set<string>();
  const empty = { findMany: jest.fn().mockResolvedValue([]) };
  const userAchievement = {
    findUnique: jest.fn(async ({ where }: any) => {
      const { userId, achievementId } = where.userId_achievementId;
      return pinned.has(`${userId}|${achievementId}`) ? { id: 1 } : null;
    }),
    createMany: jest.fn(async ({ data }: any) => {
      for (const r of data) pinned.add(`${r.userId}|${r.achievementId}`);
      return { count: data.length };
    }),
  };
  const prisma = {
    user: {
      findUnique: jest.fn().mockResolvedValue({ notifyTimezone: 'UTC' }),
    },
    rating: { findMany: jest.fn().mockResolvedValue(rows) },
    appActivity: empty,
    schemaDiaryEntry: empty,
    modeDiaryEntry: empty,
    gratitudeDiaryEntry: empty,
    userAchievement,
  };
  return { prisma: prisma as any, userAchievement, pinned };
}

const growthOf = async (prisma: any, userId = 1n) =>
  (
    await new BotAnalyticsService(withRatingDays(prisma)).getAchievements(
      userId,
    )
  ).find((a) => a.id === 'growth')!.earned;

describe('достижение «Рост» закрепляется', () => {
  beforeEach(() => {
    jest.useFakeTimers();
    jest.setSystemTime(START);
  });
  afterEach(() => jest.useRealTimers());

  it('получено → окно 14 дней ушло → достижение осталось', async () => {
    const { prisma } = makePrisma(GROWTH_ROWS);
    expect(await growthOf(prisma)).toBe(true);

    jest.setSystemTime(new Date(START.getTime() + 30 * DAY));
    expect(await growthOf(prisma)).toBe(true);
  });

  it('без роста в окне и без закрепления — не получено, записи нет', async () => {
    const { prisma, userAchievement } = makePrisma(GROWTH_ROWS);
    jest.setSystemTime(new Date(START.getTime() + 30 * DAY));
    expect(await growthOf(prisma)).toBe(false);
    expect(userAchievement.createMany).not.toHaveBeenCalled();
  });

  it('пишет один раз и без падения на повторе; чужому не достаётся', async () => {
    const { prisma, userAchievement, pinned } = makePrisma(GROWTH_ROWS);
    await growthOf(prisma);
    await growthOf(prisma);
    expect(userAchievement.createMany).toHaveBeenCalledTimes(1);
    expect(userAchievement.createMany).toHaveBeenCalledWith({
      data: [{ userId: 1n, achievementId: 'growth' }],
      skipDuplicates: true,
    });
    expect([...pinned]).toEqual(['1|growth']);
  });
});
