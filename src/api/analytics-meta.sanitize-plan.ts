import { PLAN_ADDED_SOURCE_KINDS } from '../analytics/plan-source-kinds';
import { PLAN_RUBRICS } from '../therapy/therapy-plan.types';

const RUBRICS = new Set<string>(PLAN_RUBRICS);
const SOURCE_KINDS = new Set<string>(PLAN_ADDED_SOURCE_KINDS);

// Пункт добавлен в план: рубрика, «из справочника» и необязательный вид раздела; чужой вид отбрасывается.
export function sanitizePlanAdded(
  meta: Record<string, unknown>,
): Record<string, unknown> | undefined {
  const { rubric, fromGuide, sourceKind } = meta;
  if (typeof rubric !== 'string' || !RUBRICS.has(rubric)) return undefined;
  if (typeof fromGuide !== 'boolean') return undefined;
  return typeof sourceKind === 'string' && SOURCE_KINDS.has(sourceKind)
    ? { rubric, fromGuide, sourceKind }
    : { rubric, fromGuide };
}
