// «Справочник для клиента» (#1856) — строка блока «Справочник терапевта» в /stats: сколько раз за месяц лист справочника
// открыли из вкладки «Концептуализация» и сколько — найдя клиента по имени в самом справочнике; сколько записей дописали клиентам и сколько убрали;
// сколько раз из «В плане у» перешли в план клиента.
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
    m.card_term > 0 && `по названию в карточке клиента — ${m.card_term}`,
  ].filter(Boolean);
  return parts.length > 0
    ? [`Справочник для клиента, открывали: ${parts.join(', ')}`]
    : [];
}

/** Строка про добавленные и убранные у клиента записи; ни того, ни другого — пусто. Чистая функция. */
export function formatGuideConceptAddLines(n: number, removed = 0): string[] {
  const parts = [
    n > 0 && `Добавляли клиенту из справочника: ${n}`,
    removed > 0 && `убирали: ${removed}`,
  ].filter(Boolean);
  if (parts.length === 0) return [];
  const line = parts.join(', ');
  return [line[0].toUpperCase() + line.slice(1)];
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
    card_term: byFrom.get('card_term') ?? 0,
  };
}

const countConceptEvents = (prisma: PrismaService, name: string) =>
  prisma.analyticsEvent.count({
    where: {
      name,
      createdAt: { gte: new Date(Date.now() - 30 * 86_400_000) },
    },
  });

/** Строка про переходы из «В плане у» в план клиента; не было — пусто. Чистая функция. */
export function formatGuidePlanOpenLines(n: number): string[] {
  return n > 0 ? [`Из справочника переходили в план клиента: ${n}`] : [];
}

/** Блок с дописанными строками «Справочник для клиента» и «Добавляли клиенту» за 30 дней. */
export async function withGuideClientContextLines(
  prisma: PrismaService,
  block: string,
): Promise<string> {
  const [metrics, adds, removes, planOpens] = await Promise.all([
    getGuideClientContextMetrics(prisma),
    countConceptEvents(prisma, 'guide_concept_add'),
    countConceptEvents(prisma, 'guide_concept_remove'),
    countConceptEvents(prisma, 'guide_plan_client_open'),
  ]);
  return [
    block,
    ...formatGuideClientContextLines(metrics),
    ...formatGuideConceptAddLines(adds, removes),
    ...formatGuidePlanOpenLines(planOpens),
  ].join('\n');
}
