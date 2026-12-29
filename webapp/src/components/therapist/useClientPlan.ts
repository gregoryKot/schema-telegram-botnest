// План открытого клиента для «Обзора»: приходит вместе с остальными данными карточки (useClientDetail),
// правки идут на вкладке «План» (usePlanItems) — она кладёт сюда свежие пункты.
import { useCallback, useRef, useState } from 'react';
import { api, reportClientError, type UserId } from '../../api';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';

/** `failed` — план не пришёл: это не «плана нет». */
export interface ClientPlan { items: readonly PlanItem[]; failed: boolean }
export const NO_PLAN: ClientPlan = { items: [], failed: false };

/** Не бросает: сбой плана карточку не роняет, у него свой вид на «Обзоре». */
export async function loadClientPlan(clientId: UserId): Promise<ClientPlan> {
  try {
    return { items: await api.getTherapyPlan(clientId), failed: false };
  } catch (e) {
    reportClientError({ message: 'therapy plan load failed', section: 'therapist.plan', error: e });
    return { items: [], failed: true };
  }
}

export function useClientPlan(isOpen: (id: UserId) => boolean) {
  const [plan, setPlan] = useState<ClientPlan>(NO_PLAN);
  const fresh = useRef(0); // номер последнего изменения: поздний ответ не затирает более свежие пункты
  /** Вернулись на «Обзор»: пункты могли измениться на другой вкладке. Прежний план виден, пока ответ в пути. */
  const refreshPlan = async (clientId: UserId) => {
    const mine = ++fresh.current;
    const next = await loadClientPlan(clientId);
    if (isOpen(clientId) && mine === fresh.current) setPlan((prev) => (next.failed && !prev.failed ? prev : next));
  };
  const keepPlanItems = useCallback((items: readonly PlanItem[]) => {
    fresh.current += 1;
    setPlan({ items, failed: false });
  }, []);
  return { plan, setPlan, refreshPlan, keepPlanItems };
}
