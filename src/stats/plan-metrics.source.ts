import type { PrismaService } from '../prisma/prisma.service';
import {
  PLAN_ADDED_SOURCE_KINDS,
  type PlanAddedSourceKind,
} from '../analytics/plan-source-kinds';
import { formatPlanMetrics } from './plan-metrics.format';
import type { PlanMetrics } from './plan-metrics.types';

export type PlanSourceCounts = Record<PlanAddedSourceKind, number>;

const LABELS: Record<PlanAddedSourceKind, string> = {
  mode: 'режимы',
  schema: 'схемы',
  technique: 'техники',
  concern: 'запросы',
  need: 'потребности',
  phase: 'этапы пути',
  practice: '«Для терапевта»',
};

/** Добавления в план за месяц по разделам справочника. */
export async function countPlanSources(
  prisma: PrismaService,
): Promise<PlanSourceCounts> {
  const createdAt = { gte: new Date(Date.now() - 30 * 86_400_000) };
  const counts = await Promise.all(
    PLAN_ADDED_SOURCE_KINDS.map((kind) =>
      prisma.analyticsEvent.count({
        where: {
          name: 'therapy_plan_item_added',
          createdAt,
          meta: { path: ['sourceKind'], equals: kind },
        },
      }),
    ),
  );
  return Object.fromEntries(
    PLAN_ADDED_SOURCE_KINDS.map((k, i) => [k, counts[i]]),
  ) as PlanSourceCounts;
}

/** Строка «Из каких разделов справочника добавляют в план»; пусто, если добавлений нет. */
export function formatPlanSources(counts: PlanSourceCounts): string {
  const parts = PLAN_ADDED_SOURCE_KINDS.filter((k) => counts[k] > 0).map(
    (k) => `${LABELS[k]} — ${counts[k]}`,
  );
  return parts.length === 0
    ? ''
    : `Из каких разделов справочника добавляют в план: ${parts.join(', ')}`;
}

/** Блок плана для /stats вместе с разбивкой по разделам. */
export async function renderPlanBlock(
  metrics: PlanMetrics,
  prisma: PrismaService,
): Promise<string> {
  const block = formatPlanMetrics(metrics);
  const sources = formatPlanSources(await countPlanSources(prisma));
  return sources ? `${block}\n${sources}` : block;
}
