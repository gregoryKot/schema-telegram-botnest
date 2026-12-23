// Счётчик дней (сырой COUNT DISTINCT), серия окном, прогресс пачкой и отбор
// заданий психологу на живом Postgres (правило №18). Сохранил → нашёл.
import { PrismaService } from '../src/prisma/prisma.service';
import {
  ActivityStreakMetrics,
  shiftDay,
} from '../src/bot/bot.activity-streak';
import { RatingHistoryMetrics } from '../src/bot/bot.rating-history';
import { streakProgressMany } from '../src/therapy/streak-progress-many';
import { assignedTasks } from '../src/therapy/therapy-tasks-view.queries';
import { localDate } from '../src/utils/tz';

const USER = 990_000_000_181n;
const TZ = 'Australia/Sydney';

describe('серия и счётчик дней на реальном Postgres', () => {
  let prisma: PrismaService;
  const cleanup = async () => {
    // UserTask без FK на User — чистится отдельно
    await prisma.userTask.deleteMany({ where: { userId: USER } });
    await prisma.user.deleteMany({ where: { id: USER } });
  };
  const today = localDate(TZ);

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    await cleanup();
    await prisma.user.create({ data: { id: USER, notifyTimezone: TZ } });
  });

  afterAll(async () => {
    await cleanup();
    await prisma.$disconnect();
  });

  it('пусто — 0 дней и нет серии', async () => {
    const history = new RatingHistoryMetrics(prisma);
    expect(await history.getTotalDaysFilled(USER)).toBe(0);
    const streak = new ActivityStreakMetrics(prisma);
    expect(await streak.getCurrentStreak(USER)).toBe(0);
  });

  it('60 дней подряд (длиннее окна) и день после разрыва', async () => {
    const days = Array.from({ length: 60 }, (_, i) => shiftDay(today, -i));
    days.push(shiftDay(today, -100));
    await prisma.rating.createMany({
      data: days.flatMap((date) =>
        ['safety', 'autonomy'].map((needId) => ({
          userId: USER,
          date,
          needId,
          value: 5,
        })),
      ),
    });
    const streak = new ActivityStreakMetrics(prisma);
    const history = new RatingHistoryMetrics(prisma);
    expect(await history.getTotalDaysFilled(USER)).toBe(61);
    expect(await streak.getCurrentStreak(USER)).toBe(60);
    expect(await streak.getStreakData(USER)).toMatchObject({
      currentStreak: 60,
      longestStreak: 60,
      totalDays: 61,
      todayDone: true,
    });
    const task = {
      type: 'tracker_streak',
      createdAt: new Date(Date.now() - 3 * 86_400_000),
      targetDays: 7,
      completedAt: null,
    };
    const [progress] = await streakProgressMany(prisma, USER, [task], TZ);
    expect(progress).toBe(4); // день назначения и три после него

    const THERAPIST = USER + 1n;
    const at = (daysAgo: number) => new Date(Date.now() - daysAgo * 86_400_000);
    const row = (text: string, done: boolean | null, closed: Date | null) => ({
      userId: USER,
      assignedBy: THERAPIST,
      type: 'custom',
      text,
      done,
      completedAt: closed,
      createdAt: at(text === 'old' ? 30 : 1),
    });
    await prisma.userTask.createMany({
      data: [
        row('old', true, at(0)),
        row('new', false, at(1)),
        row('open', null, null),
      ],
    });
    const list = await assignedTasks(prisma, THERAPIST, USER);
    expect(list.map((t) => t.text).sort()).toEqual(['new', 'old', 'open']);
    expect(list[list.length - 1].text).toBe('old');
  });
});
