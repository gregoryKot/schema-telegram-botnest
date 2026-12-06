// Агрегаты админки, посчитанные в Postgres: в память приходит по строке на
// день, фичу или человека из топа, а не все события окна (правило №18).
import type { PrismaService } from '../../prisma/prisma.service';
import { FEATURES, OTHER_FEATURE } from './admin-feature-dictionary';
import { REPORT_TZ, type EventUserCount } from './admin-overview.builders';
import { PEOPLE_LIMIT } from './admin-people.builders';

export interface FeatureCount {
  id: string;
  events: number;
  users: number;
}

/** Сколько разных людей заходило с дня `from` (включительно). */
export async function countDistinctActiveSince(
  prisma: PrismaService,
  from: string,
): Promise<number> {
  const [row] = await prisma.$queryRaw<Array<{ n: bigint }>>`
    SELECT count(DISTINCT "userId")::bigint AS n
    FROM "AppActivity"
    WHERE "date" >= ${from}`;
  return Number(row?.n ?? 0);
}

/** Заходившие с дня `from`; «только бот» — ни одного дня с открытием сайта. */
export async function countActiveChannelsSince(
  prisma: PrismaService,
  from: string,
): Promise<{ active: number; onlyBot: number }> {
  const [row] = await prisma.$queryRaw<
    Array<{ active: bigint; only_bot: bigint }>
  >`
    SELECT count(*)::bigint AS active,
           count(*) FILTER (WHERE NOT t.has_app)::bigint AS only_bot
    FROM (
      SELECT bool_or("source" = 'app') AS has_app
      FROM "AppActivity"
      WHERE "date" >= ${from}
      GROUP BY "userId"
    ) t`;
  return {
    active: Number(row?.active ?? 0),
    onlyBot: Number(row?.only_bot ?? 0),
  };
}

/** Новые люди по календарным дням МСК с момента `since`. */
export async function newUsersPerDay(
  prisma: PrismaService,
  since: Date,
): Promise<Map<string, number>> {
  const rows = await prisma.$queryRaw<Array<{ day: string; n: bigint }>>`
    SELECT to_char(("createdAt" AT TIME ZONE 'UTC' AT TIME ZONE ${REPORT_TZ})::date, 'YYYY-MM-DD') AS day,
           count(*)::bigint AS n
    FROM "User"
    WHERE "createdAt" >= ${since}
    GROUP BY 1`;
  return new Map(rows.map((r) => [r.day, Number(r.n)]));
}

const DICT = FEATURES.flatMap((f) => f.events.map((e) => [e, f.id] as const));

/** Действия и разные люди по фичам словаря; незнакомое событие — «Другое». */
export async function featureCounts(
  prisma: PrismaService,
  since: Date,
): Promise<FeatureCount[]> {
  const names = DICT.map(([e]) => e);
  const ids = DICT.map(([, id]) => id);
  const rows = await prisma.$queryRaw<
    Array<{ id: string; events: bigint; users: bigint }>
  >`
    WITH dict AS (
      SELECT * FROM unnest(${names}::text[], ${ids}::text[]) AS d(name, feature)
    )
    SELECT COALESCE(d.feature, ${OTHER_FEATURE.id}) AS id,
           count(*)::bigint AS events,
           count(DISTINCT e."userId")::bigint AS users
    FROM "AnalyticsEvent" e
    LEFT JOIN dict d ON d.name = e.name
    WHERE e."createdAt" >= ${since}
    GROUP BY 1`;
  return rows.map((r) => ({
    id: r.id,
    events: Number(r.events),
    users: Number(r.users),
  }));
}

/** Пары «событие – человек» только для топа: порядок — действия, затем id,
 *  как у topPeople, поэтому топ из этих пар тот же, что из всех. Событие между
 *  двумя запросами может сдвинуть счёт — для админки допустимо. */
export async function topPeoplePairs(
  prisma: PrismaService,
  since: Date,
  limit = PEOPLE_LIMIT,
): Promise<EventUserCount[]> {
  const top = await prisma.$queryRaw<Array<{ userId: bigint }>>`
    SELECT "userId"
    FROM "AnalyticsEvent"
    WHERE "createdAt" >= ${since} AND "userId" IS NOT NULL
    GROUP BY "userId"
    ORDER BY count(*) DESC, "userId" ASC
    LIMIT ${limit}`;
  if (top.length === 0) return [];
  const rows = await prisma.analyticsEvent.groupBy({
    by: ['name', 'userId'],
    where: {
      createdAt: { gte: since },
      userId: { in: top.map((r) => r.userId) },
    },
    _count: { _all: true },
  });
  return rows.map((r) => ({
    name: r.name,
    userId: r.userId,
    count: r._count._all,
  }));
}
