// Вид раздела справочника, откуда пункт попал в план: поле sourceKind в meta события
// therapy_plan_item_added (необязательное). Подписи для /stats — src/stats/plan-metrics.source.ts.
export const PLAN_ADDED_SOURCE_KINDS = [
  'mode',
  'schema',
  'technique',
  'concern',
  'need',
  'phase',
  'practice',
] as const;
export type PlanAddedSourceKind = (typeof PLAN_ADDED_SOURCE_KINDS)[number];
