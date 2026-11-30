import { PAPER_HUE } from '../../../../../shared/src/theme/signKeys';
import type { PlanItem, PlanStatus } from '../../../../../shared/src/therapy/plan/planItem';
import type { PlanWorkSummary } from '../../../../../shared/src/therapy/plan/planWork';

/** Тон ярлыка статуса на бумаге: в работе — солома, намечено — небо, сделано — зелень; отложенное и ненужное — сирень (тише текстом). */
export const PLAN_STATUS_HUE: Record<PlanStatus, number> = {
  active: PAPER_HUE.straw, planned: PAPER_HUE.sky, done: PAPER_HUE.sage, postponed: PAPER_HUE.lilac, dropped: PAPER_HUE.lilac,
};

/** Оттенок ярлыка; неизвестный статус читается как «намечено» (так же, как подпись). */
export function statusHue(status: string): number {
  return PLAN_STATUS_HUE[status as PlanStatus] ?? PLAN_STATUS_HUE.planned;
}

export interface WorkedRow { item: PlanItem; summary: PlanWorkSummary }

/** Пункты, над которыми работали на сессиях, — свежие первыми (дата, затем id записи), не больше `limit`. */
export function workedRows(items: readonly PlanItem[], work: ReadonlyMap<number, PlanWorkSummary>, limit = 8): WorkedRow[] {
  return items
    .flatMap((item) => { const summary = work.get(item.id); return summary ? [{ item, summary }] : []; })
    .sort((a, b) => b.summary.lastDate.localeCompare(a.summary.lastDate) || b.summary.lastNoteId - a.summary.lastNoteId)
    .slice(0, limit);
}
