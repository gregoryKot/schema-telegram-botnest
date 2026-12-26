// Удаление аккаунта на РЕАЛЬНОМ Postgres: там, где FK с каскадом нет, строки
// чистит только deleteAllUserData. Колонки берутся из самой базы — новая ссылка
// на человека без каскада и без фикстуры здесь роняет спек.
import { Logger } from '@nestjs/common';
import { PrismaService } from '../src/prisma/prisma.service';
import { deleteAllUserData } from '../src/bot/account.delete';

const GONE = 774_000_001n; // удаляемый: и терапевт, и клиент
const THERAPIST = 774_000_002n;
const CLIENT = 774_000_003n;
const USERS = [GONE, THERAPIST, CLIENT];
// bigint-колонки, которые не ссылаются на удаляемого человека.
const NOT_A_REFERENCE = [
  'User.id',
  'BroadcastRun.adminId',
  'BroadcastRun.cursor',
];
// Пары «терапевт → клиент»: удаляемый клиентом, терапевтом и посторонняя пара.
const PAIRS = [
  { therapistId: THERAPIST, clientId: GONE },
  { therapistId: GONE, clientId: CLIENT },
  { therapistId: THERAPIST, clientId: CLIENT },
];

describe('удаление аккаунта на живом Postgres: таблицы без каскада', () => {
  let prisma: PrismaService;

  async function wipe() {
    const sides = {
      where: {
        OR: [{ therapistId: { in: USERS } }, { clientId: { in: USERS } }],
      },
    };
    await prisma.clientConceptualization.deleteMany(sides);
    await prisma.fullConcept.deleteMany(sides);
    await prisma.therapistNote.deleteMany(sides);
    await prisma.therapyPlanItem.deleteMany(sides);
    await prisma.therapyPath.deleteMany(sides);
    await prisma.modeMap.deleteMany(sides);
    await prisma.therapistCustomMode.deleteMany({
      where: { therapistId: { in: USERS } },
    });
    await prisma.userTask.deleteMany({ where: { assignedBy: { in: USERS } } });
    await prisma.userTask.deleteMany({ where: { userId: { in: USERS } } });
    await prisma.emailToken.deleteMany({ where: { userId: { in: USERS } } });
    await prisma.loginTicket.deleteMany({
      where: { deviceCodeHash: { startsWith: 'del-' } },
    });
    await prisma.booking.deleteMany({
      where: { cancelToken: { startsWith: 'del-' } },
    });
    await prisma.donation.deleteMany({ where: { amount: 774 } });
    await prisma.subscription.deleteMany({
      where: { cancelToken: { startsWith: 'del-' } },
    });
    await prisma.user.deleteMany({ where: { id: { in: USERS } } });
  }

  /** Сколько строк ссылается на удаляемого, по каждой колонке без каскада. */
  async function references(): Promise<Record<string, number>> {
    const columns = await prisma.$queryRawUnsafe<{ t: string; c: string }[]>(`
      SELECT col.table_name AS t, col.column_name AS c
      FROM information_schema.columns col
      WHERE col.table_schema = 'public' AND col.data_type = 'bigint'
        AND NOT EXISTS (
          SELECT 1 FROM pg_constraint k
          JOIN pg_attribute a
            ON a.attrelid = k.conrelid AND a.attnum = ANY (k.conkey)
          WHERE k.contype = 'f' AND k.confdeltype = 'c'
            AND k.confrelid = '"User"'::regclass
            AND k.conrelid = format('%I', col.table_name)::regclass
            AND a.attname = col.column_name)
      ORDER BY 1, 2`);
    const out: Record<string, number> = {};
    for (const { t, c } of columns) {
      if (NOT_A_REFERENCE.includes(`${t}.${c}`)) continue;
      const [{ n }] = await prisma.$queryRawUnsafe<{ n: number }[]>(
        `SELECT count(*)::int AS n FROM "${t}" WHERE "${c}" = ${GONE}`,
      );
      out[`${t}.${c}`] = n;
    }
    return out;
  }

  async function seed() {
    await prisma.user.createMany({ data: USERS.map((id) => ({ id })) });
    for (const [i, pair] of PAIRS.entries()) {
      await prisma.therapyRelation.create({
        data: { ...pair, code: `del-${i}` },
      });
      await prisma.clientConceptualization.create({ data: pair });
      await prisma.fullConcept.create({ data: pair });
      await prisma.modeMap.create({ data: pair });
      await prisma.therapistNote.create({
        data: { ...pair, date: '2026-01-01', text: 'x' },
      });
      await prisma.therapyPlanItem.create({
        data: { ...pair, rubric: 'goal', text: 'x' },
      });
      await prisma.therapyPath.create({
        data: { ...pair, startDate: '2026-01-01' },
      });
      await prisma.guideMark.create({
        data: { ...pair, address: 'a', snapshot: 'x' },
      });
    }
    await prisma.therapistCustomMode.create({
      data: { therapistId: GONE, name: 'x' },
    });
    // Своё задание и задание офлайн-клиенту (userId = -TherapyRelation.id).
    await prisma.userTask.createMany({
      data: [
        { userId: GONE, type: 'custom', text: 'x' },
        { userId: -774n, assignedBy: GONE, type: 'custom', text: 'x' },
      ],
    });
    await prisma.pair.create({
      data: { code: 'del-pair', userId1: THERAPIST, userId2: GONE },
    });
    await prisma.emailToken.create({
      data: {
        userId: GONE,
        tokenHash: 'del-token',
        email: 'x',
        purpose: 'login',
        expiresAt: new Date(),
      },
    });
    await prisma.therapistRequest.create({
      data: {
        userId: THERAPIST,
        reviewedBy: GONE,
        fullName: 'x',
        qualification: 'x',
        contacts: 'x',
      },
    });
    // По строке на каждое условие OR: общая строка прятала бы выпавшее.
    const tickets = [{ shownToTelegramId: GONE }, { approvedUserId: GONE }];
    for (const [i, ref] of tickets.entries()) {
      await prisma.loginTicket.create({
        data: {
          ...ref,
          deviceCodeHash: `del-device-${i}`,
          userCodeHash: `del-user-${i}`,
          provider: 'telegram',
          expiresAt: new Date(),
        },
      });
    }
    const bookings = [{ userId: GONE }, { clientTelegramId: GONE }];
    for (const [i, ref] of bookings.entries()) {
      await prisma.booking.create({
        data: {
          ...ref,
          startsAt: new Date(`2020-01-0${i + 1}T10:00:00Z`),
          durationMin: 50,
          clientName: 'x',
          clientContact: 'x',
          cancelToken: `del-booking-${i}`,
        },
      });
    }
    await prisma.donation.create({ data: { amount: 774, userId: GONE } });
    const subscriptions = [{ userId: GONE }, { telegramId: GONE }];
    for (const [i, ref] of subscriptions.entries()) {
      await prisma.subscription.create({
        data: {
          ...ref,
          period: 'month',
          amount: 100,
          cancelToken: `del-sub-${i}`,
        },
      });
    }
  }

  beforeAll(async () => {
    prisma = new PrismaService();
    await prisma.$connect();
    await wipe();
  });

  afterAll(async () => {
    await wipe();
    await prisma.$disconnect();
  });

  it('после удаления на человека не ссылается ни одна строка', async () => {
    await seed();
    const before = await references();
    // Пусто здесь = для колонки нет фикстуры, и проверка ниже её не видит.
    expect(Object.keys(before).filter((k) => before[k] === 0)).toEqual([]);

    await deleteAllUserData(prisma, new Logger('spec'), GONE);

    const after = await references();
    expect(Object.keys(after).filter((k) => after[k] > 0)).toEqual([]);
    // SetNull занулил бы ссылку и без удаления: сами строки должны исчезнуть.
    const relations = await prisma.therapyRelation.findMany({
      where: { code: { startsWith: 'del-' } },
      select: { code: true },
    });
    expect(relations).toEqual([{ code: 'del-2' }]);
    expect(await prisma.pair.count({ where: { code: 'del-pair' } })).toBe(0);
    // Посторонняя пара не задета.
    const where = { therapistId: THERAPIST, clientId: CLIENT };
    expect(await prisma.modeMap.count({ where })).toBe(1);
    expect(await prisma.clientConceptualization.count({ where })).toBe(1);
  });
});
