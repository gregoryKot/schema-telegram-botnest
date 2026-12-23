// Полуночный обход читает данные пачками (planner-chunk-reads.ts) — итог обязан
// совпасть с поштучным. Ожидания записаны прогоном на поштучном коде; читаются
// из базы («сохранил → нашёл»). Живой Postgres: groupBy и локи — его свойства.
import { PrismaService } from '../src/prisma/prisma.service';
import { AccountService } from '../src/bot/account.service';
import type { BotService } from '../src/bot/bot.service';
import { BotAnalyticsService } from '../src/bot/bot.analytics.service';
import { PracticesService } from '../src/bot/practices.service';
import { NotificationService } from '../src/notification/notification.service';
import { NotificationCadenceService } from '../src/notification/notification.cadence.service';
import { NotificationPlannerService } from '../src/notification/notification.planner.service';
import { decryptPayload } from '../src/notification/notification-payload.crypto';
import { addDaysLocal } from '../src/notification/notification.time';
import { MidnightPlanner } from '../src/telegram/telegram.midnight-planner';
import { vapidEnv } from './perf/scenario-env';
import { cleanupOwnershipFixtures } from './e2e-support/cleanup-fixtures';

const BASE = 773_100_000n;
const ALL = Array.from({ length: 21 }, (_, i) => BASE + BigInt(i + 1));

/** `n` дней назад от `today` подряд, начиная с `from` дней назад. */
const days = (today: string, from: number, n: number) =>
  Array.from({ length: n }, (_, i) => addDaysLocal(today, -(from + i)));

describe('Полуночный обход пачками: тот же набор уведомлений', () => {
  const prisma = new PrismaService();
  const notifications = new NotificationService(prisma);
  const analytics = new BotAnalyticsService(prisma);
  const planner = new NotificationPlannerService(
    notifications,
    new NotificationCadenceService(prisma, notifications, analytics),
    {} as BotService,
    analytics,
    new PracticesService(prisma),
  );
  const errors: string[] = [];

  // Без ключей VAPID hasPush всегда false и ветка инсайта не проходится.
  beforeAll(async () => {
    Object.assign(process.env, vapidEnv());
    await prisma.$connect();
  });
  afterEach(() => jest.useRealTimers());
  afterAll(async () => {
    await cleanupOwnershipFixtures(prisma, ALL);
    await prisma.$disconnect();
  });

  function walker(ids: bigint[]) {
    const accounts = new AccountService(prisma);
    return new MidnightPlanner(
      {
        getAllUsersWithSettings: async () =>
          (await accounts.getAllUsersWithSettings())
            .filter((u) => ids.includes(u.id))
            .sort((a, b) => Number(a.id - b.id)),
      },
      planner,
      {
        claimRun: async () => true,
        finishRun: async () => undefined,
        unfinishedRun: async () => null,
      },
      {
        log: () => undefined,
        warn: () => undefined,
        error: (m: string) => void errors.push(m),
      },
    );
  }

  async function user(n: number, data: object = {}) {
    const id = BASE + BigInt(n);
    await prisma.user.create({
      data: {
        id,
        disclaimerAccepted: true,
        notifyTimezone: 'Europe/Moscow',
        notifyLocalHour: 20,
        ...data,
      },
    });
    return id;
  }

  const rate = (
    userId: bigint,
    dates: string[],
    value = 7,
    needs = ['safety'],
  ) =>
    prisma.rating.createMany({
      data: dates.flatMap((date) =>
        needs.map((needId) => ({ userId, date, needId, value })),
      ),
    });

  const sent = (userId: bigint, at: string) =>
    prisma.scheduledNotification.create({
      data: {
        userId,
        type: 'reminder',
        sendAt: new Date(at),
        sentAt: new Date(at),
      },
    });

  const plan = (userId: bigint, scheduledDate: string) =>
    prisma.practicePlan.create({
      data: { userId, needId: 'safety', practiceText: 'x', scheduledDate },
    });

  /** Люди с разными настройками, поясами и историей; `today` — день обхода. */
  async function seed(now: Date) {
    await cleanupOwnershipFixtures(prisma, ALL);
    const today = now.toISOString().slice(0, 10);
    const off = { notifyReminderEnabled: false };
    const paused = { notifyPausedUntil: new Date(now.getTime() + 86_400_000) };
    const over = { notifyPausedUntil: new Date(now.getTime() - 86_400_000) };
    await user(1); // новичок без записей
    const gamer = await user(2, { notifyGamified: true });
    await rate(gamer, days(today, 1, 3));
    await prisma.gratitudeDiaryEntry.create({
      data: { userId: gamer, date: addDaysLocal(today, -4), items: [] },
    });
    await prisma.schemaDiaryEntry.create({
      data: {
        userId: gamer,
        trigger: 'x',
        schemaIds: [],
        emotions: [],
        createdAt: new Date(now.getTime() - 5 * 86_400_000),
      },
    });
    await prisma.modeDiaryEntry.create({
      data: {
        userId: gamer,
        modeId: 'm',
        situation: 'x',
        createdAt: new Date(now.getTime() - 6 * 86_400_000),
      },
    });
    await rate(await user(3), days(today, 1, 45)); // серия длиннее окна
    await rate(await user(4), days(today, 3, 1));
    await rate(await user(5), days(today, 7, 1));
    await rate(await user(6), days(today, 14, 6));
    await rate(await user(7), days(today, 30, 1));
    await rate(await user(8), days(today, 75, 1));
    await user(9, paused);
    await user(10, over);
    const welcomed = await user(11, over);
    await notifications.schedule(welcomed, 'welcome_back', now);
    const planned = await user(12, off);
    await rate(planned, days(today, 1, 1));
    await plan(planned, today);
    await plan(planned, addDaysLocal(today, -1));
    const pushed = await user(13, off);
    await rate(pushed, days(today, 0, 4), 2, ['safety', 'limits']);
    await prisma.pushSubscription.create({
      data: {
        userId: pushed,
        endpointHash: `e2e-${pushed}`,
        endpoint: 'e',
        p256dh: 'p',
        auth: 'a',
      },
    });
    const ignoring = await user(14, {
      notifyTimezone: 'Asia/Vladivostok',
      notifyLocalHour: 8,
      notifyIgnoredCount: 2,
    });
    await sent(ignoring, `${addDaysLocal(today, -1)}T00:00:00Z`);
    const back = await user(15, { notifyAdaptiveLevel: 2 });
    await rate(back, days(today, 1, 3));
    const west = await user(16, {
      notifyTimezone: 'America/Los_Angeles',
      notifyLocalHour: 9,
    });
    await rate(west, days(today, 1, 2));
    await user(17, { notifyLastEvalDate: today }); // день уже спланирован
    await user(18, { notifyTimezone: 'Not/AZone' }); // ошибка на человеке
    await user(19, { notifyNextRemindDate: addDaysLocal(today, 3) });
    const vdk = await user(20, {
      notifyTimezone: 'Asia/Vladivostok',
      notifyLocalHour: 8,
      ...off,
    });
    await plan(vdk, today);
    await user(21, { addressForm: 'vy' });
  }

  async function outcome() {
    const lines: string[] = [];
    for (const id of ALL) {
      const u = await prisma.user.findUniqueOrThrow({ where: { id } });
      const rows = await prisma.scheduledNotification.findMany({
        where: { userId: id, sentAt: null, cancelledAt: null },
        orderBy: { type: 'asc' },
      });
      const queue = rows.map((r) => {
        const p = decryptPayload(r.payload);
        return `${r.type}@${r.sendAt.toISOString().slice(5, 16)}${p ? JSON.stringify(p) : ''}`;
      });
      lines.push(
        `${id - BASE}: ${queue.join(' ')} | ${u.notifyIgnoredCount}/${u.notifyAdaptiveLevel} ` +
          `next=${u.notifyNextRemindDate} eval=${u.notifyLastEvalDate} seq=${u.notifyReminderSeq}`,
      );
    }
    return lines;
  }

  async function walkAt(iso: string) {
    const now = new Date(iso);
    jest.useFakeTimers({
      now,
      doNotFake: [
        'nextTick',
        'setImmediate',
        'clearImmediate',
        'setTimeout',
        'clearTimeout',
        'setInterval',
        'clearInterval',
        'queueMicrotask',
        'hrtime',
        'performance',
      ],
    });
    await seed(now);
    errors.length = 0;
    await walker(ALL).run(now);
    expect(errors).toEqual([
      `Midnight planner failed for userId=${BASE + 18n}`,
    ]);
    return outcome();
  }

  it('будний день', async () => {
    expect(await walkAt('2026-11-05T00:05:00Z')).toMatchSnapshot();
  });

  it('воскресенье: сводка', async () => {
    expect(await walkAt('2026-11-08T00:05:00Z')).toMatchSnapshot();
  });

  it('1-е число: донат', async () => {
    expect(await walkAt('2026-12-01T00:05:00Z')).toMatchSnapshot();
  });

  it('пустой список людей', async () => {
    errors.length = 0;
    await walker([]).run(new Date());
    expect(errors).toEqual([]);
  });
});
