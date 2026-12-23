// Дни серии, посчитанные базой, обязаны совпадать с правилом «день в поясе
// юзера» (localDate) — и прогресс пачкой в /tasks клиента (правила №4, №18).
import { PrismaService } from '../src/prisma/prisma.service';
import {
  ActivityStreakMetrics,
  shiftDay,
} from '../src/bot/bot.activity-streak';
import { readActiveDays } from '../src/bot/active-days';
import { TherapyTasksService } from '../src/therapy/therapy-tasks.service';
import { localDate, localMidnightUTC } from '../src/utils/tz';

const USER = 990_000_000_261n;
const OTHER = USER + 1n;

const prisma = new PrismaService();
const cleanup = async () => {
  await prisma.userTask.deleteMany({ where: { userId: USER } });
  await prisma.user.deleteMany({ where: { id: { in: [USER, OTHER] } } });
};
const seedUsers = async (tz: string) => {
  await cleanup();
  await prisma.user.createMany({
    data: [USER, OTHER].map((id) => ({ id, notifyTimezone: tz })),
  });
};

const schema = (createdAt: Date, userId = USER) =>
  prisma.schemaDiaryEntry.create({
    data: { userId, createdAt, trigger: 'x', emotions: [], schemaIds: [] },
  });
const mode = (createdAt: Date, userId = USER) =>
  prisma.modeDiaryEntry.create({
    data: { userId, createdAt, modeId: 'x', situation: 'x' },
  });
const thanks = (date: string, userId = USER) =>
  prisma.gratitudeDiaryEntry.create({ data: { userId, date, items: [] } });
const rating = (date: string, userId = USER, needId = 'safety') =>
  prisma.rating.create({ data: { userId, date, needId, value: 5 } });

beforeAll(() => prisma.$connect());
afterAll(async () => {
  await cleanup();
  await prisma.$disconnect();
});

// '+03:00' и 'CET' Intl и Postgres понимают по-разному — их тоже сверяем
describe.each([
  'Europe/Moscow',
  'Australia/Sydney',
  'America/Los_Angeles',
  'Asia/Kathmandu',
  '+03:00',
  'CET',
  // Легаси-имена: Postgres без tzdata-legacy их не знает
  'Europe/Kiev',
  'Asia/Calcutta',
  'Asia/Saigon',
  'Asia/Katmandu',
  'America/Buenos_Aires',
  'US/Pacific',
])('дни серии, пояс %s', (tz) => {
  const today = localDate(tz);
  const day = (ago: number) => shiftDay(today, -ago);
  // Полночь пояса в начале дня «ago дней назад»
  const mid = (ago: number, shiftMs = 0) =>
    new Date(localMidnightUTC(day(ago), tz).getTime() + shiftMs);
  const read = () => new ActivityStreakMetrics(prisma).getStreakData(USER);
  const dots = (days: number[]) => {
    const dow = (new Date(`${today}T00:00:00Z`).getUTCDay() + 6) % 7;
    return Array.from({ length: 7 }, (_, i) => days.includes(dow - i));
  };

  beforeAll(() => seedUsers(tz));

  it('пусто', async () => {
    expect(await read()).toEqual({
      currentStreak: 0,
      longestStreak: 0,
      totalDays: 0,
      todayDone: false,
      weekDots: Array(7).fill(false),
    });
  });

  it('смена суток, разрыв, четыре источника, дубли и чужие записи', async () => {
    await schema(mid(0, -1)); // миг до полуночи — вчера
    await mode(mid(2)); // ровно полночь — позавчера
    await thanks(day(3));
    await rating(day(3)); // тот же день из второго источника
    await rating(day(5)); // разрыв на 4-м
    await rating(day(5), USER, 'autonomy');
    for (const ago of [23, 22, 21, 20]) await schema(mid(ago, 1));
    await mode(mid(20, 2));
    await schema(mid(9), OTHER);
    await rating(day(0), OTHER);
    const before = [1, 2, 3, 5, 20, 21, 22, 23];
    const days = [...(await readActiveDays(prisma, USER, 'UTC'))!];
    expect(days).toContain(day(3));
    expect(days).toHaveLength(new Set(days).size);
    expect(await read()).toEqual({
      currentStreak: 3,
      longestStreak: 4,
      totalDays: 8,
      todayDone: false,
      weekDots: dots(before),
    });
    await mode(mid(0));
    expect(await read()).toEqual({
      currentStreak: 4,
      longestStreak: 4,
      totalDays: 9,
      todayDone: true,
      weekDots: dots([0, ...before]),
    });
  });

  it('переходы на летнее время: день тот же, что у localDate', async () => {
    await seedUsers(tz);
    const moments = [
      '2025-03-09T07:59:59.999Z',
      '2025-03-09T08:00:00.000Z',
      '2025-03-29T22:59:59.999Z',
      '2025-04-05T12:59:59.999Z',
      '2025-04-05T13:00:00.000Z',
      '2025-06-30T21:30:00.000Z',
      '2025-10-04T13:59:59.999Z',
      '2025-10-04T14:00:00.000Z',
      '2025-12-31T18:15:00.000Z',
    ].map((iso) => new Date(iso));
    for (const [i, at] of moments.entries()) await (i % 2 ? mode : schema)(at);
    const expected = new Set(moments.map((at) => localDate(tz, at)));
    const days =
      (await readActiveDays(prisma, USER, tz)) ??
      (await new ActivityStreakMetrics(prisma).getActiveDates(USER, tz));
    expect([...days].sort()).toEqual([...expected].sort());
    expect((await read()).totalDays).toBe(expected.size);
  });
});

describe('/tasks клиента: прогресс серий пачкой', () => {
  const tz = 'Australia/Sydney';
  const today = localDate(tz);
  const day = (ago: number) => shiftDay(today, -ago);
  const mid = (ago: number, shiftMs = 0) =>
    new Date(localMidnightUTC(day(ago), tz).getTime() + shiftMs);

  beforeAll(() => seedUsers(tz));

  it('у каждого задания своё окно и свой источник', async () => {
    const service = new TherapyTasksService(prisma, {} as never);
    expect(await service.getTasks(USER)).toEqual([]);
    const task = (
      text: string,
      type: string,
      ago: number,
      targetDays: number | null = 7,
    ) =>
      prisma.userTask.create({
        data: {
          userId: USER,
          type,
          text,
          targetDays,
          createdAt: mid(ago, 1000),
        },
      });
    await task('tracker', 'tracker_streak', 3);
    await task('diary', 'diary_streak', 3);
    await task('schema', 'schema_diary', 1);
    await task('mode', 'mode_diary', 5);
    await task('custom', 'custom', 3);
    await task('endless', 'tracker_streak', 3, null);
    for (const ago of [0, 1, 3, 4]) await rating(day(ago));
    await schema(mid(1)); // вчера
    await schema(mid(1, -1)); // позавчера
    await mode(mid(3)); // начало окна «3 дня назад»
    await mode(mid(3, -1)); // до окна diary, внутри окна mode
    await thanks(day(0));
    await schema(mid(0), OTHER);

    const list = await service.getTasks(USER);
    const view = Object.fromEntries(
      list.map((t) => [t.text, [t.progress, t.doneToday]]),
    );
    expect(view).toEqual({
      tracker: [3, true],
      diary: [4, true],
      schema: [1, undefined],
      mode: [2, undefined],
      custom: [undefined, undefined],
      endless: [undefined, true],
    });
  });
});
