// Окно «Повторов недели» в календарных днях человека: Rating.date — его день,
// а крон один на всех (понедельник 09:23 UTC).
import {
  addDaysLocal,
  localDateString,
  utcInstantForLocalHour,
} from './notification.time';
import type { RepeatModeEntry, RepeatRating } from './weekly-repeat';

export interface LocalWeekWindow {
  /** Первый день окна YYYY-MM-DD (включительно) — для Rating.date. */
  sinceDate: string;
  /** День после окна, «сегодня» человека (не включается). */
  untilDate: string;
  /** Местная полночь sinceDate / untilDate — для createdAt разборов. */
  since: Date;
  until: Date;
}

/**
 * 7 полных календарных дней человека до его «сегодня». Пояс не распознан — UTC.
 * Rating.date — день в поясе человека, поэтому и окно считается от его даты.
 */
export function localWeekWindow(tz: string, now: Date): LocalWeekWindow {
  const zone = isKnownTimezone(tz) ? tz : 'UTC';
  const untilDate = localDateString(zone, now);
  const sinceDate = addDaysLocal(untilDate, -7);
  return {
    sinceDate,
    untilDate,
    since: utcInstantForLocalHour(sinceDate, 0, zone),
    until: utcInstantForLocalHour(untilDate, 0, zone),
  };
}

function isKnownTimezone(tz: string): boolean {
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: tz });
    return true;
  } catch {
    return false;
  }
}

/** Разборы и оценки человека, попавшие в его окно. */
export function withinWindow<M extends RepeatModeEntry, R extends RepeatRating>(
  w: LocalWeekWindow,
  modes: M[],
  ratings: R[],
): [M[], R[]] {
  return [
    modes.filter((m) => m.createdAt >= w.since && m.createdAt < w.until),
    ratings.filter((r) => r.date >= w.sinceDate && r.date < w.untilDate),
  ];
}

/** Начало окна для отбора в БД: шире окна любого пояса (UTC−12…+14), точное — в памяти. */
export function widestWindow(now: Date): { since: Date; sinceDate: string } {
  return {
    since: new Date(now.getTime() - 9 * 86_400_000),
    sinceDate: addDaysLocal(now.toISOString().slice(0, 10), -8),
  };
}
