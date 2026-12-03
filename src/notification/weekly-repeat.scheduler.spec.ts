import { WeeklyRepeatScheduler } from './weekly-repeat.scheduler';

// Разборы — позавчера: «сегодня» в окно не входит.
const at = new Date(Date.now() - 2 * 86_400_000);
const tz = 'Europe/Moscow';
function build(opts: {
  claim?: boolean;
  pending?: boolean;
  queuedThisWeek?: boolean;
  modes?: unknown[];
  ratings?: unknown[];
  bot?: unknown;
}) {
  const user = {
    findMany: jest
      .fn()
      .mockResolvedValueOnce([{ id: 1n, notifyTimezone: tz }])
      .mockResolvedValue([]),
  };
  const prisma = {
    user,
    modeDiaryEntry: { findMany: jest.fn().mockResolvedValue(opts.modes ?? []) },
    rating: { findMany: jest.fn().mockResolvedValue(opts.ratings ?? []) },
  };
  const notifications = {
    hasSince: jest.fn().mockResolvedValue(opts.queuedThisWeek ?? false),
    hasPending: jest.fn().mockResolvedValue(opts.pending ?? false),
    schedule: jest.fn().mockResolvedValue(undefined),
  };
  const cronLeader = {
    claimRun: jest.fn().mockResolvedValue(opts.claim ?? true),
  };
  const analytics = { track: jest.fn().mockResolvedValue(undefined) };
  const sched = new WeeklyRepeatScheduler(
    prisma as never,
    notifications as never,
    cronLeader as never,
    ('bot' in opts ? opts.bot : {}) as never,
    analytics as never,
  );
  return { sched, prisma, notifications, cronLeader, analytics };
}
const twoModes = [1, 2].map(() => ({
  userId: 1n,
  modeId: 'punitive_critic',
  createdAt: at,
}));

describe('WeeklyRepeatScheduler', () => {
  it('аренду не взяли — ничего не ставит и базу не читает', async () => {
    const t = build({ claim: false, modes: twoModes });
    await t.sched.run();
    expect(t.prisma.user.findMany.mock.calls).toEqual([]);
    expect(t.notifications.schedule.mock.calls).toEqual([]);
  });

  it('без бота аренду не берёт', async () => {
    const t = build({ bot: null });
    await t.sched.run();
    expect(t.cronLeader.claimRun.mock.calls).toEqual([]);
  });

  it('повтор — строка очереди с ключами и событие', async () => {
    const t = build({ modes: twoModes });
    await t.sched.run();
    expect(t.notifications.schedule).toHaveBeenCalledWith(
      1n,
      'weekly_repeat',
      expect.any(Date),
      { kind: 'mode', key: 'punitive_critic', count: 2 },
    );
    expect(t.analytics.track).toHaveBeenCalledWith(1n, 'weekly_repeat_queued', {
      kind: 'mode',
    });
  });

  it('повторов нет — не ставит', async () => {
    const t = build({ modes: [twoModes[0]] });
    await t.sched.run();
    expect(t.notifications.schedule.mock.calls).toEqual([]);
  });

  it('уже есть неотправленное — не ставит второе', async () => {
    const t = build({ modes: twoModes, pending: true });
    await t.sched.run();
    expect(t.notifications.schedule.mock.calls).toEqual([]);
  });

  it('на этой неделе уже ставили (в т.ч. отправлено) — догоняющий тик не дублирует', async () => {
    const t = build({ modes: twoModes, queuedThisWeek: true });
    await t.sched.run();
    expect(t.notifications.schedule.mock.calls).toEqual([]);
  });

  it('сбой на одном пользователе: остальным ставит, а повтор в неделю дошлёт только им', async () => {
    const queued = new Set<bigint>();
    const three = [1n, 2n, 3n].map((id) => ({ id, notifyTimezone: tz }));
    const t = build({ modes: [] });
    t.prisma.user.findMany = jest
      .fn()
      .mockResolvedValueOnce(three)
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce(three)
      .mockResolvedValue([]);
    t.prisma.modeDiaryEntry.findMany.mockImplementation(async () =>
      [1n, 2n, 3n].flatMap((userId) => twoModes.map((m) => ({ ...m, userId }))),
    );
    t.notifications.hasSince.mockImplementation(async (u: bigint) =>
      queued.has(u),
    );
    let fail = true;
    t.notifications.schedule.mockImplementation(async (u: bigint) => {
      if (u === 2n && fail) throw new Error('db');
      queued.add(u);
    });
    await t.sched.run();
    expect([...queued]).toEqual([1n, 3n]);
    fail = false;
    t.notifications.schedule.mockClear();
    await t.sched.run();
    expect(t.notifications.schedule.mock.calls.map((c) => c[0])).toEqual([2n]);
  });

  describe('окно — календарные дни в поясе человека', () => {
    // Понедельник 09:23 UTC: в Сиднее уже вечер понедельника, в Гонолулу ещё воскресенье.
    beforeEach(() => {
      jest.useFakeTimers({ now: new Date('2026-11-30T09:23:00Z') });
    });
    afterEach(() => jest.useRealTimers());

    const lowOn = (dates: string[]) =>
      dates.map((date) => ({ userId: 1n, needId: 'play', date, value: 2 }));
    async function queuedFor(notifyTimezone: string, dates: string[]) {
      const t = build({ ratings: lowOn(dates) });
      t.prisma.user.findMany = jest
        .fn()
        .mockResolvedValueOnce([{ id: 1n, notifyTimezone }])
        .mockResolvedValue([]);
      await t.sched.run();
      return t.notifications.schedule.mock.calls.map((c) => c[3]);
    }

    it('Сидней: прошлая неделя пн–вс, сегодняшний понедельник не считается', async () => {
      expect(
        await queuedFor('Australia/Sydney', ['2026-11-23', '2026-11-29']),
      ).toEqual([{ kind: 'need', key: 'play', count: 2 }]);
      expect(
        await queuedFor('Australia/Sydney', ['2026-11-29', '2026-11-30']),
      ).toEqual([]);
    });

    it('Гонолулу: у человека ещё воскресенье — оно сегодня и не считается, а 22-е входит', async () => {
      expect(
        await queuedFor('Pacific/Honolulu', ['2026-11-22', '2026-11-28']),
      ).toEqual([{ kind: 'need', key: 'play', count: 2 }]);
      expect(
        await queuedFor('Pacific/Honolulu', ['2026-11-28', '2026-11-29']),
      ).toEqual([]);
    });
  });
});
