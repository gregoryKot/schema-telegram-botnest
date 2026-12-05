// Сверка (№4): агрегаты админки в Postgres отдают ровно то, что прежний
// расчёт в памяти по всем строкам окна. Прежний расчёт — эталон здесь, на
// живой базе (№18). База общая, но прогон --runInBand: оба расчёта видят одно.
import { PrismaService } from '../src/prisma/prisma.service';
import {
  countDistinctActiveSince,
  featureCounts,
  newUsersPerDay,
} from '../src/analytics/admin/admin-analytics.aggregates';
import { AdminAnalyticsQueries } from '../src/analytics/admin/admin-analytics.queries';
import { featureOf } from '../src/analytics/admin/admin-feature-dictionary';
import {
  REPORT_TZ,
  bucketByDay,
  windowDates,
} from '../src/analytics/admin/admin-overview.builders';
import { topPeople } from '../src/analytics/admin/admin-people.builders';
import { localDate } from '../src/utils/tz';

const IDS = [999_000_710_001n, 999_000_710_002n, 999_000_710_003n];
const [A, B, C] = IDS;
const DAY = 86_400_000;

describe('агрегаты админки в базе = прежний расчёт в памяти', () => {
  let prisma: PrismaService;
  let q: AdminAnalyticsQueries;
  const since = new Date(Date.now() - 7 * DAY);
  const today = localDate(REPORT_TZ);
  const dates = windowDates(8, today);

  const cleanup = async () => {
    await prisma.analyticsEvent.deleteMany({ where: { userId: { in: IDS } } });
    await prisma.user.deleteMany({ where: { id: { in: IDS } } });
  };

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    q = new AdminAnalyticsQueries(prisma);
    await cleanup();
    const ago = (d: number) => new Date(Date.now() - d * DAY);
    await prisma.user.createMany({
      data: [
        { id: A, createdAt: ago(1) },
        { id: B, createdAt: ago(3) },
        { id: C, createdAt: ago(30) },
      ],
    });
    await prisma.appActivity.createMany({
      data: [
        { userId: A, date: dates[7] },
        { userId: A, date: dates[6] },
        { userId: B, date: dates[2] },
        { userId: C, date: '2020-01-01' },
      ],
    });
    const ev = (userId: bigint | null, name: string, d = 1) => ({
      userId,
      name,
      createdAt: ago(d),
    });
    await prisma.analyticsEvent.createMany({
      data: [
        ev(A, 'share_card'),
        ev(A, 'share_result'),
        ev(B, 'share_result', 2),
        ev(B, 'client_error'),
        ev(B, 'нет_в_словаре'),
        ev(null, 'share_card'),
        ev(C, 'share_card', 20),
      ],
    });
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  const pairs = async () =>
    (
      await prisma.analyticsEvent.groupBy({
        by: ['name', 'userId'],
        where: { createdAt: { gte: since } },
        _count: { _all: true },
      })
    ).map((r) => ({ name: r.name, userId: r.userId, count: r._count._all }));

  it('фичи: действия и разные люди', async () => {
    const acc = new Map<string, { events: number; users: Set<string> }>();
    for (const r of await pairs()) {
      const id = featureOf(r.name).id;
      const cur = acc.get(id) ?? { events: 0, users: new Set<string>() };
      cur.events += r.count;
      if (r.userId !== null) cur.users.add(String(r.userId));
      acc.set(id, cur);
    }
    const expected = [...acc].map(([id, v]) => ({
      id,
      events: v.events,
      users: v.users.size,
    }));
    const byId = (a: { id: string }, b: { id: string }) =>
      a.id.localeCompare(b.id);
    expect((await featureCounts(prisma, since)).sort(byId)).toEqual(
      expected.sort(byId),
    );
    expect(expected.find((f) => f.id === 'share')?.users).toBeGreaterThan(0);
  });

  it('топ людей: тот же список и те же фичи', async () => {
    const expected = topPeople(await pairs());
    expect(topPeople(await q.eventsByNameUser(since))).toEqual(expected);
  });

  it('разные люди с заходами с дня', async () => {
    for (const from of [dates[7], dates[2], dates[0]]) {
      const old = await prisma.appActivity.groupBy({
        by: ['userId'],
        where: { date: { gte: from } },
      });
      expect(await countDistinctActiveSince(prisma, from)).toBe(old.length);
    }
  });

  it('новые люди: итог и раскладка по дням МСК', async () => {
    const moments = (
      await prisma.user.findMany({
        where: { createdAt: { gte: since } },
        select: { createdAt: true },
      })
    ).map((r) => r.createdAt);
    const perDay = await newUsersPerDay(prisma, since);
    expect([...perDay.values()].reduce((a, b) => a + b, 0)).toBe(
      moments.length,
    );
    expect(dates.map((d) => perDay.get(d) ?? 0)).toEqual(
      bucketByDay(dates, moments),
    );
  });

  it('пустое окно — пусто, без NaN', async () => {
    const future = new Date(Date.now() + DAY);
    expect(await featureCounts(prisma, future)).toEqual([]);
    expect((await newUsersPerDay(prisma, future)).size).toBe(0);
    expect(await q.eventsByNameUser(future)).toEqual([]);
    expect(await countDistinctActiveSince(prisma, '2999-01-01')).toBe(0);
  });
});
