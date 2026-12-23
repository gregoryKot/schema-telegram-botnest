import type { PrismaService } from '../prisma/prisma.service';

// Все дни с записями о себе за всю историю — одним запросом: дни сворачивает
// и дедуплицирует база, а не Node. Источники те же, что у getActiveDates.
// Живая сверка — test/raw-sql-live-streak-days.e2e-spec.ts (правило №18).

/**
 * Пояса, которые Postgres читает так же, как Intl: `Область/Город` и UTC.
 * «+03:00» он понимает с обратным знаком, «CET» — без летнего времени.
 */
export function sqlReadsZone(tz: string): boolean {
  return tz === 'UTC' || /^[A-Za-z]+\/[A-Za-z0-9_+\-/]+$/.test(tz);
}

export async function readActiveDays(
  prisma: Pick<PrismaService, '$queryRaw'>,
  userId: bigint,
  tz: string,
): Promise<Set<string>> {
  // createdAt — UTC без пояса: сначала объявляем его UTC, потом переводим
  const rows = await prisma.$queryRaw<{ day: string }[]>`
    SELECT "date" AS day FROM "Rating" WHERE "userId" = ${userId}
    UNION
    SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${tz}, 'YYYY-MM-DD')
    FROM "SchemaDiaryEntry" WHERE "userId" = ${userId}
    UNION
    SELECT to_char(("createdAt" AT TIME ZONE 'UTC') AT TIME ZONE ${tz}, 'YYYY-MM-DD')
    FROM "ModeDiaryEntry" WHERE "userId" = ${userId}
    UNION
    SELECT "date" FROM "GratitudeDiaryEntry" WHERE "userId" = ${userId}`;
  return new Set(rows.map((r) => r.day));
}
