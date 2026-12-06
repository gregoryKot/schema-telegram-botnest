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

// Окна админки — дни МСК строкой, `AppActivity.date` — день человека строкой
// (так пишет recordActivity): сравнение строк, момент времени не участвует.
describe('заходы на границе суток считаются по дню человека', () => {
  const V = 999_000_710_011n; // Владивосток, UTC+10
  const W = 999_000_710_012n; // Богота, UTC−5
  let prisma: PrismaService;
  let q: AdminAnalyticsQueries;
  // 15:30Z — в МСК 18:30 9-го, во Владивостоке уже 01:30 10-го.
  const atV = new Date('2037-03-09T15:30:00Z');
  // 02:00Z — в МСК 05:00 10-го, в Боготе ещё 21:00 9-го.
  const atW = new Date('2037-03-10T02:00:00Z');

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    q = new AdminAnalyticsQueries(prisma);
    await prisma.user.deleteMany({ where: { id: { in: [V, W] } } });
    await prisma.user.createMany({ data: [{ id: V }, { id: W }] });
    await prisma.appActivity.createMany({
      data: [
        { userId: V, date: localDate('Asia/Vladivostok', atV) },
        { userId: W, date: localDate('America/Bogota', atW) },
      ],
    });
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { id: { in: [V, W] } } });
    await prisma.$disconnect();
  });

  it('день в окне — день человека, а не МСК', async () => {
    expect(localDate(REPORT_TZ, atV)).toBe('2037-03-09');
    expect(localDate(REPORT_TZ, atW)).toBe('2037-03-10');
    const perDay = await q.activePerDay('2037-03-09', '2037-03-10');
    expect(Object.fromEntries(perDay)).toEqual({
      '2037-03-09': 1,
      '2037-03-10': 1,
    });
    const info = await q.activityOf([V, W], '2037-03-10');
    expect(info.get(String(V))).toEqual({
      activeDays: 1,
      lastActive: '2037-03-10',
    });
    expect(info.get(String(W))).toEqual({
      activeDays: 0,
      lastActive: '2037-03-09',
    });
    expect(await q.distinctActiveSince('2037-03-10')).toBe(1);
    expect(await q.distinctActiveSince('2037-03-09')).toBe(2);
  });

  it('день человека позже МСК входит в окно, когда до него дошла МСК', async () => {
    const today = localDate(REPORT_TZ, atV);
    const dates = windowDates(1, today);
    const perDay = await q.activePerDay(dates[0], today);
    expect(perDay.get('2037-03-10')).toBeUndefined();
    expect(perDay.get('2037-03-09')).toBe(1);
  });
});
