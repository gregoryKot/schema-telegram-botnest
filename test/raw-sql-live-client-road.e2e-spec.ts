// Блок «Как люди идут по пути» на живом Postgres (правило №18): кто считается
// человеком на пути, что считается разбором, и что вторая запись того же
// человека не делает из него двоих. Сверяем прирост — база общая с соседями.
import { PrismaService } from '../src/prisma/prisma.service';
import { WEB_USER_ID_MIN } from '../src/auth/user-id-range';
import { ClientRoadMetricsService } from '../src/stats/client-road-metrics.service';
import type { ClientRoadMetrics } from '../src/stats/client-road-metrics.format';

const BASE = 990_000_000_300n;
const WALKER = BASE + 1n; // прошёл всё, есть Telegram
const STEADY = BASE + 2n; // «ровный день» и подробный дневник — не разборы
const MUTED = BASE + 3n; // один разбор, напоминания выключены
const THERAPIST = BASE + 4n;
const OWNER = BASE + 5n;
const IDLE = BASE + 6n; // ничего не делал
const WEB = WEB_USER_ID_MIN + BASE; // аккаунт сайта: писать некуда
const FLAGGED = BASE + 7n; // терапевт только по флагу
const SCHEMA = BASE + 8n; // ответ в карточке схемы
const ALL = [
  FLAGGED,
  SCHEMA,
  WALKER,
  STEADY,
  MUTED,
  THERAPIST,
  OWNER,
  IDLE,
  WEB,
];

const prisma = new PrismaService();
const service = new ClientRoadMetricsService(prisma);
const savedAdmin = process.env.ADMIN_ID;
const cleanup = () => prisma.user.deleteMany({ where: { id: { in: ALL } } });

const rate = (userId: bigint, ...dates: string[]) =>
  prisma.rating.createMany({
    data: dates.flatMap((date) =>
      ['safety', 'play'].map((needId) => ({ userId, date, needId, value: 4 })),
    ),
  });
const entry = (userId: bigint, over: object) =>
  prisma.modeDiaryEntry.create({
    data: { userId, modeId: 'vulnerable_child', situation: 'x', ...over },
  });
const quickCase = (userId: bigint) =>
  entry(userId, { fromCase: true, actions: 'уйти' });

beforeAll(async () => {
  process.env.ADMIN_ID = String(OWNER);
  await prisma.$connect();
  await cleanup();
});
afterAll(async () => {
  if (savedAdmin === undefined) delete process.env.ADMIN_ID;
  else process.env.ADMIN_ID = savedAdmin;
  await cleanup();
  await prisma.$disconnect();
});

it('считает людей, а не записи; терапевт, владелец и «ровный день» не в счёт', async () => {
  const before = await service.getMetrics();
  expect(await service.render()).not.toMatch(/NaN|undefined|null/);

  await prisma.user.createMany({
    data: ALL.map((id) => ({
      id,
      role: id === THERAPIST ? 'THERAPIST' : 'CLIENT',
      therapistMode: id === FLAGGED,
      notifyReminderEnabled: id !== MUTED,
    })),
  });
  await rate(WALKER, '2026-12-01', '2026-12-02', '2026-12-05');
  await quickCase(WALKER);
  await quickCase(WALKER);
  await entry(WALKER, { healthyResponse: 'я рядом' });
  await entry(STEADY, { fromCase: true, modeId: 'healthy_adult' });
  await entry(STEADY, { healthyResponse: 'это пройдёт' });
  await quickCase(MUTED);
  await rate(WEB, '2026-12-01');
  await prisma.userModeNote.create({
    data: { userId: WEB, modeId: 'punitive_critic', healthyView: 'хватит' },
  });
  await prisma.userSchemaNote.create({
    data: { userId: SCHEMA, schemaId: 'abandonment', healthyView: 'я тут' },
  });
  for (const id of [THERAPIST, FLAGGED, OWNER]) {
    await rate(id, '2026-12-01', '2026-12-02', '2026-12-03');
    await quickCase(id);
    await quickCase(id);
  }

  const after = await service.getMetrics();
  const grown = Object.fromEntries(
    Object.entries(after).map(([k, v]) => [
      k,
      v - before[k as keyof ClientRoadMetrics],
    ]),
  );
  expect(grown).toEqual({
    people: 5, // WALKER, STEADY, MUTED, WEB, SCHEMA
    tracker1: 2, // WALKER, WEB
    tracker3: 1,
    case1: 2, // WALKER, MUTED
    case2: 1,
    adult: 4, // WALKER, STEADY, WEB (карточка режима), SCHEMA
    reachable: 4, // все, кроме WEB
    remindersOn: 3, // и кроме MUTED
  });
});
