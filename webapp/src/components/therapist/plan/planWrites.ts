// Запись дел плана: общая для вкладки «План работы» и добора листа после заметки сессии.
import { api, type UserId } from '../../../api';
import type { PlanItem, PlanRubric, PlanStatus } from '../../../../../shared/src/therapy/plan/planItem';
import type { SessionPick } from '../../../../../shared/src/therapy/path/fillSession';
import { trackPlanItemAdded, trackPlanItemStatus } from '../../../../../shared/src/share/planAnalytics';

export async function savePlanStatus(item: PlanItem, status: PlanStatus): Promise<PlanItem> {
  const saved = await api.updatePlanItem(item.id, { status });
  trackPlanItemStatus(api, status, item.phaseId !== null);
  return saved;
}

/** Новый пункт: в фазе (null — вне фаз), со статусом active — сразу на сессию. */
export async function saveNewPlanItem(clientId: UserId, rubric: PlanRubric, text: string, phaseId: number | null, status?: PlanStatus, sourceAddress?: string): Promise<PlanItem[]> {
  const { items } = await api.createPlanItems({
    clientIds: [String(clientId)], rubric, text,
    ...(phaseId !== null && { phaseId }), ...(status && { status }), ...(sourceAddress && { sourceAddress }),
  });
  trackPlanItemAdded(api, rubric, sourceAddress);
  return items;
}

/** Дело на сессию: намеченный пункт становится active, нового в плане ещё нет — создаётся. */
export const bringPick = (
  pick: SessionPick, phaseId: number | null,
  setStatus: (item: PlanItem, status: PlanStatus) => Promise<unknown>,
  create: (rubric: PlanRubric, text: string, phaseId: number | null, status: PlanStatus, sourceAddress?: string) => Promise<unknown>,
) => (pick.kind === 'item'
  ? setStatus(pick.item, 'active')
  : create(pick.seed.rubric, pick.seed.text, phaseId, 'active', pick.seed.sourceAddress));
