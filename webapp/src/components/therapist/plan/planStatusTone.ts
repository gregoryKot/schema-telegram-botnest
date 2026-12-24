import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import type { PlanWorkSummary } from '../../../../../shared/src/therapy/plan/planWork';

export interface WorkedRow { item: PlanItem; summary: PlanWorkSummary }

/** Пункты, над которыми работали на сессиях, — свежие первыми (дата, затем id записи), не больше `limit`. */
export function workedRows(items: readonly PlanItem[], work: ReadonlyMap<number, PlanWorkSummary>, limit = 8): WorkedRow[] {
  return items
    .flatMap((item) => { const summary = work.get(item.id); return summary ? [{ item, summary }] : []; })
    .sort((a, b) => b.summary.lastDate.localeCompare(a.summary.lastDate) || b.summary.lastNoteId - a.summary.lastNoteId)
    .slice(0, limit);
}
