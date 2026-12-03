import type { PrismaService } from '../prisma/prisma.service';

type MetaValue = string | number | boolean;

/** Счётчик разреза: события с meta[k1] = a (и meta[k2] = b, если b задан). */
export type MetaCount = (a: MetaValue, b?: MetaValue) => number;

/**
 * События `name` за окно в разрезе одного-двух полей meta — один проход по
 * окну вместо `count` на каждое значение (P8 в docs/PERF_PLANS.md).
 * `->>` отдаёт текст, поэтому число и булево сравниваются по `String(v)`.
 */
export async function metaBreakdown(
  prisma: PrismaService,
  name: string,
  since: Date,
  k1: string,
  k2: string = k1,
): Promise<MetaCount> {
  const rows = await prisma.$queryRaw<
    Array<{ a: string | null; b: string | null; c: bigint }>
  >`
    SELECT "meta"->>${k1} AS a, "meta"->>${k2} AS b, count(*)::bigint AS c
    FROM "AnalyticsEvent"
    WHERE "name" = ${name} AND "createdAt" >= ${since}
    GROUP BY 1, 2`;
  return (a, b) =>
    rows
      .filter(
        (r) => r.a === String(a) && (b === undefined || r.b === String(b)),
      )
      .reduce((sum, r) => sum + Number(r.c), 0);
}
