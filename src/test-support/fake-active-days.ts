// Эмуляция запроса readActiveDays (src/bot/active-days.ts) для фейковых Prisma;
// сам SQL доказывает test/raw-sql-live-streak-days.e2e-spec.ts (правило №18).
import { localDate } from '../utils/tz';
import { makeFakeQueryRaw } from './fake-client-streaks';

interface Sources {
  ratings: readonly { userId?: bigint; date: string }[];
  schemas: readonly { userId?: bigint; createdAt: Date }[];
  modes: readonly { userId?: bigint; createdAt: Date }[];
  thanks: readonly { userId?: bigint; date: string }[];
}

export function activeDayRows(src: Sources, tz: string) {
  const days = [
    ...[...src.ratings, ...src.thanks].map((r) => r.date),
    ...[...src.schemas, ...src.modes].map((r) => localDate(tz, r.createdAt)),
  ];
  return [...new Set(days)].map((day) => ({ day }));
}

/** Шаблонный `$queryRaw` дней серии; остальные запросы — в `next`. */
export function withActiveDays(
  sources: (userId: bigint) => Sources,
  next: (...args: any[]) => Promise<unknown>,
) {
  return jest.fn((query: any, ...values: unknown[]) => {
    const sql = Array.isArray(query) ? query.join('?') : '';
    if (!sql.includes('UNION') || !sql.includes('"ModeDiaryEntry"'))
      return next(query, ...values);
    // Первые параметры запроса: userId (оценки), затем пояс дневника схем
    const [userId, tz] = values as [bigint, string];
    return Promise.resolve(activeDayRows(sources(userId), tz));
  });
}

type Rows = { _rows: any[] };

/** `$queryRaw` e2e-фейка: дни серии одного юзера и стрик клиентов. */
export function fakeQueryRawFor(tables: {
  rating: Rows;
  schemaDiaryEntry: Rows;
  modeDiaryEntry: Rows;
  gratitudeDiaryEntry: Rows;
}) {
  return withActiveDays(
    (userId) => {
      const own = (t: Rows) => t._rows.filter((r) => r.userId === userId);
      return {
        ratings: own(tables.rating),
        schemas: own(tables.schemaDiaryEntry),
        modes: own(tables.modeDiaryEntry),
        thanks: own(tables.gratitudeDiaryEntry),
      };
    },
    makeFakeQueryRaw(() => tables.rating._rows),
  );
}

// withRatingDays: то же для мок-Prisma юнит-спеков. Окно читает `groupBy`
// оценок, всю историю — readActiveDays; обе поверх `findMany` теста.
type Delegate<T> = { findMany: (args: unknown) => Promise<T[]> };

export function withRatingDays<T>(prisma: T): T {
  const db = prisma as {
    rating: Delegate<{ date: string }> & { groupBy?: unknown };
    schemaDiaryEntry?: Delegate<{ createdAt: Date }>;
    modeDiaryEntry?: Delegate<{ createdAt: Date }>;
    gratitudeDiaryEntry?: Delegate<{ date: string }>;
    $queryRaw?: unknown;
  };
  db.rating.groupBy = jest.fn(async (args: { where: unknown }) => {
    const rows = await db.rating.findMany({ where: args.where });
    return [...new Set(rows.map((r) => r.date))].map((date) => ({ date }));
  });
  db.$queryRaw = jest.fn(async (_sql: unknown, userId: bigint, tz: string) => {
    const args = { where: { userId } };
    const [ratings, schemas, modes, thanks] = await Promise.all([
      db.rating.findMany(args),
      db.schemaDiaryEntry?.findMany(args) ?? [],
      db.modeDiaryEntry?.findMany(args) ?? [],
      db.gratitudeDiaryEntry?.findMany(args) ?? [],
    ]);
    return activeDayRows({ ratings, schemas, modes, thanks }, tz);
  });
  return prisma;
}
