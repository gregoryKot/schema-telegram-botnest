// Над какими пунктами плана работали на сессиях и когда в последний раз.
import { formatDateString } from '../../utils/calendarDate';
import { pluralRu } from '../../utils/pluralRu';

export interface PlanWorkEntry {
  noteId: number;
  /** Дата записи, как у `TherapistNote.date`. */
  date: string;
  planItemIds: number[];
}

export interface PlanWorkSummary {
  count: number;
  lastDate: string;
  lastNoteId: number;
}

/** Последняя запись — с наибольшей датой (`YYYY-MM-DD` сравнивается строкой), при равных — с большим id. */
export function summarizePlanWork(
  entries: readonly PlanWorkEntry[],
): Map<number, PlanWorkSummary> {
  const out = new Map<number, PlanWorkSummary>();
  for (const e of entries) {
    for (const id of new Set(e.planItemIds)) {
      const prev = out.get(id);
      if (!prev) {
        out.set(id, { count: 1, lastDate: e.date, lastNoteId: e.noteId });
        continue;
      }
      const newer =
        e.date > prev.lastDate ||
        (e.date === prev.lastDate && e.noteId > prev.lastNoteId);
      out.set(id, {
        count: prev.count + 1,
        lastDate: newer ? e.date : prev.lastDate,
        lastNoteId: newer ? e.noteId : prev.lastNoteId,
      });
    }
  }
  return out;
}

/** «работали 3 раза, последний — 12 ноября»; один раз — «работали 1 раз — 12 ноября». */
export function planWorkLine(s: PlanWorkSummary): string {
  const date = formatDateString(s.lastDate, { day: 'numeric', month: 'long' });
  const times = `${s.count} ${pluralRu(s.count, 'раз', 'раза', 'раз')}`;
  if (s.count === 1) return `работали ${times}${date && ` — ${date}`}`;
  return `работали ${times}${date && `, последний — ${date}`}`;
}
