// События «Плана работы» (№8): поля — src/analytics/plan-events.constants.ts, без текста пункта и клиента (№7).
import type { PlanRubric, PlanStatus } from '../therapy/plan/planItem';
import { addedMeta } from './planSourceKind';

export const THERAPY_PLAN_ITEM_ADDED_EVENT = 'therapy_plan_item_added';
export const THERAPY_PLAN_ITEM_STATUS_EVENT = 'therapy_plan_item_status';

interface PlanTracker {
  trackEvent(name: string, meta?: Record<string, unknown>): void;
}

/** Пункт добавлен; sourceAddress — раздел справочника, из которого он взят (свой пункт — без него). */
export function trackPlanItemAdded(
  api: PlanTracker,
  rubric: PlanRubric,
  sourceAddress?: string | null,
): void {
  const meta = addedMeta(rubric, sourceAddress);
  api.trackEvent(THERAPY_PLAN_ITEM_ADDED_EVENT, meta);
}

/** Терапевт переключил статус пункта; inPhase — пункт лежит в фазе пути. */
export function trackPlanItemStatus(
  api: PlanTracker,
  status: PlanStatus,
  inPhase: boolean,
): void {
  api.trackEvent(THERAPY_PLAN_ITEM_STATUS_EVENT, { status, inPhase });
}
