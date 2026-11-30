import { useState } from 'react';
import type { UserId } from '../../../api';
import { PlanAddSheet } from '../plan/PlanAddSheet';
import { planDraft, type PlanDraft } from './guidePlan';
import type { PlanFn } from './guidePlanAction';

export type { PlanFn };

/**
 * Черновик «В план» листов справочника: `planFrom` — колбэк листов записи (нет `plan` — кнопок нет), `setDraft` — готовый
 * черновик (техника), `sheet` — лист выбора частей поверх: с `clientId` — в план клиента, без — терапевт выбирает клиентов.
 */
export function usePlanDraft(plan?: { clientId?: UserId; onAdded?: () => void }) {
  const [draft, setDraft] = useState<PlanDraft | null>(null);
  const planFrom: PlanFn | undefined = plan && ((seed, from) => setDraft(planDraft(seed, from)));
  const sheet = plan && draft && <PlanAddSheet draft={draft} clientId={plan.clientId} onAdded={plan.onAdded} onClose={() => setDraft(null)} />;
  return { planFrom, setDraft, sheet };
}
