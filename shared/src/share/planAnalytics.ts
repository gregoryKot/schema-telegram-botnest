// Аналитика вкладки «План работы» карточки клиента (кабинет терапевта, правило №8).
// Allow-list и смысл полей — src/analytics/plan-events.constants.ts; в событие: рубрика, «из справочника», вид записи,
// статус, «в фазе», без текста пункта и клиента (№7). Имя в trackEvent — литералом (трипваер analytics-sync).
import { parseAddress } from '../schemaTherapy/guide/address/addressFormat';
import type { PlanRubric, PlanStatus } from '../therapy/plan/planItem';

export const THERAPY_PLAN_ITEM_ADDED_EVENT = 'therapy_plan_item_added';
export const THERAPY_PLAN_ITEM_STATUS_EVENT = 'therapy_plan_item_status';

interface PlanTracker {
  trackEvent(name: string, meta?: Record<string, unknown>): void;
}

/** Вид записи справочника в событии: вид статьи из адреса, «Для терапевта» — practice. */
export const PLAN_SOURCE_KINDS = [
  'mode',
  'schema',
  'technique',
  'concern',
  'need',
  'phase',
  'practice',
] as const;
export type PlanSourceKind = (typeof PLAN_SOURCE_KINDS)[number];

export function planSourceKind(
  sourceAddress: string | null | undefined,
): PlanSourceKind | null {
  const kind = sourceAddress ? parseAddress(sourceAddress)?.kind : null;
  if (!kind) return null;
  return kind === 'note' ? 'practice' : kind;
}

/** Пункт добавлен в план; sourceAddress — раздел справочника, из которого он взят (свой пункт — без него). */
export function trackPlanItemAdded(
  api: PlanTracker,
  rubric: PlanRubric,
  sourceAddress?: string | null,
): void {
  const sourceKind = planSourceKind(sourceAddress);
  api.trackEvent('therapy_plan_item_added', {
    rubric,
    fromGuide: sourceKind !== null,
    ...(sourceKind && { sourceKind }),
  });
}

/** Терапевт переключил статус пункта; inPhase — пункт лежит в фазе пути. */
export function trackPlanItemStatus(
  api: PlanTracker,
  status: PlanStatus,
  inPhase: boolean,
): void {
  api.trackEvent('therapy_plan_item_status', { status, inPhase });
}
