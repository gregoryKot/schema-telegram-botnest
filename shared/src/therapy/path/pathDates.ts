// Даты фаз пути клиента (#1522): прошлое — как было на деле, будущее — по срокам; календарные дни — правило №25.
import { shiftCalendarDay } from '../../utils/calendarDate';
import type { PathPhase } from './pathModel';

export interface PhaseDates {
  /** Первый день фазы. */
  start: string;
  /** День, с которого идёт следующая фаза (сам в фазу не входит). */
  end: string;
}

type DatedPhase = Pick<PathPhase, 'weeks'> &
  Partial<Pick<PathPhase, 'startedAt' | 'endedAt'>>;

/**
 * Пройденная фаза — со дня начала до дня конца; идущая — со дня начала на свой срок; дальше сроки идут подряд.
 * Дня начала нет (старые записи) — считаем от конца предыдущей или от старта пути. У незаконченной фазы без
 * срока и у всего после неё дат нет — null.
 */
export function phaseDates(
  startDate: string,
  phases: readonly DatedPhase[],
): (PhaseDates | null)[] {
  let cursor: string | null = startDate;
  return phases.map(({ weeks, startedAt, endedAt }) => {
    const start: string | null = startedAt ?? cursor;
    if (endedAt != null) {
      cursor = endedAt;
      return {
        start: start && start < endedAt ? start : endedAt,
        end: endedAt,
      };
    }
    cursor =
      start == null || weeks == null
        ? null
        : shiftCalendarDay(start, weeks * 7);
    return start == null || cursor == null ? null : { start, end: cursor };
  });
}

/** Плановый конец пути; без фаз — день старта; конец какой-то фазы неизвестен — null. */
export function pathEndDate(
  startDate: string,
  phases: readonly DatedPhase[],
): string | null {
  const dates = phaseDates(startDate, phases);
  return dates.length === 0 ? startDate : (dates.at(-1)?.end ?? null);
}
