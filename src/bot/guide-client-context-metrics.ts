// «Справочник для клиента» (#1856) — строка блока «Справочник терапевта» в /stats: сколько раз за месяц лист справочника
// открыли из вкладки «Концептуализация» и сколько — найдя клиента по имени в самом справочнике; сколько записей дописали клиентам.
import type { PrismaService } from '../prisma/prisma.service';
import type { GUIDE_CLIENT_CONTEXT_FROM } from '../analytics/guide-client-context.constants';

export type GuideClientContextMetrics = Record<
  (typeof GUIDE_CLIENT_CONTEXT_FROM)[number],
  number
>;

/** Строки блока; никто не открывал — пусто, источник без открытий не печатается. Чистая функция. */
export function formatGuideClientContextLines(
  m: GuideClientContextMetrics,
): string[] {
  const parts = [
    m.concept > 0 && `из вкладки «Концептуализация» — ${m.concept}`,
    m.guide_clients > 0 &&
      `по имени клиента из справочника — ${m.guide_clients}`,
    m.plan_advice > 0 && `из вкладки «План работы» — ${m.plan_advice}`,
  ].filter(Boolean);
  return parts.length > 0
    ? [`Справочник для клиента, открывали: ${parts.join(', ')}`]
    : [];
}

/** Строка про добавленные клиенту записи; никто не добавлял — пусто. Чистая функция. */
export function formatGuideConceptAddLines(n: number): string[] {
  return n > 0 ? [`Добавляли клиенту из справочника: ${n}`] : [];
}

export async function getGuideClientContextMetrics(
  prisma: PrismaService,
): Promise<GuideClientContextMetrics> {
  const since = new Date(Date.now() - 30 * 86_400_000);
  // Один GROUP BY вместо запроса на каждое значение from (perf-сценарий stats-report).
  const rows = await prisma.$queryRaw<Array<{ f: string | null; n: number }>>`
    SELECT meta->>'from' AS f, count(*)::int AS n
    FROM "AnalyticsEvent"
    WHERE name = 'guide_client_context_open' AND "createdAt" >= ${since}
    GROUP BY 1`;
  const byFrom = new Map(rows.map((r) => [r.f, r.n]));
  return {
    concept: byFrom.get('concept') ?? 0,
    guide_clients: byFrom.get('guide_clients') ?? 0,
    plan_advice: byFrom.get('plan_advice') ?? 0,
  };
}

const countConceptAdds = (prisma: PrismaService) =>
  prisma.analyticsEvent.count({
    where: {
      name: 'guide_concept_add',
      createdAt: { gte: new Date(Date.now() - 30 * 86_400_000) },
    },
  });

/** Блок с дописанными строками «Справочник для клиента» и «Добавляли клиенту» за 30 дней. */
export async function withGuideClientContextLines(
  prisma: PrismaService,
  block: string,
): Promise<string> {
  const [metrics, adds] = await Promise.all([
    getGuideClientContextMetrics(prisma),
    countConceptAdds(prisma),
  ]);
  return [
    block,
    ...formatGuideClientContextLines(metrics),
    ...formatGuideConceptAddLines(adds),
  ].join('\n');
}
