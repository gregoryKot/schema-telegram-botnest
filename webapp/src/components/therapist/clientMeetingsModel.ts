import type { TherapyClientSummary } from '../../api';
import { upcomingSession } from '../../../../shared/src/therapy/upcomingSession';
import { todayStr } from '../../utils/format';
import { DAY_NAMES } from '../../../../shared/src/therapy/clientSheetHelpers';
import { dateStringMs, dateStringParts } from '../../../../shared/src/utils/calendarDate';
import { MONTHS_GENITIVE } from '../../../../shared/src/utils/dateText';
import { sessionRelative } from './sessionRelative';

/** Ни ближайшей сессии, ни дней встреч, ни даты начала — блоку «Встречи» нечего показать. */
export function meetingsEmpty(c: Pick<TherapyClientSummary, 'nextSession' | 'meetingDays' | 'therapyStartDate'>): boolean {
  const days = c.meetingDays ?? [];
  return !upcomingSession(c.nextSession, days) && days.length === 0 && !c.therapyStartDate;
}

const NEAR_DAYS = 183;

/** Встреча в шапке (`YYYY-MM-DD[THH:mm]`): «Сегодня, 18:00», «Сб, 26 декабря, 11:00»; год — только у далёкой и не этого года. */
export function meetingLabel(at: string, today: string = todayStr()): string {
  const day = at.slice(0, 10);
  const time = at.split('T')[1]?.slice(0, 5);
  const rel = sessionRelative(day, today);
  const head = rel === 'сегодня' ? 'Сегодня' : rel === 'завтра' ? 'Завтра' : longDay(day, today);
  return time ? `${head}, ${time}` : head;
}

function longDay(day: string, today: string): string {
  const parts = dateStringParts(day);
  if (!parts) return '';
  const far = day.slice(0, 4) !== today.slice(0, 4) && (dateStringMs(day) - dateStringMs(today)) / 86_400_000 > NEAR_DAYS;
  return `${DAY_NAMES[parts.weekday]}, ${parts.day} ${MONTHS_GENITIVE[parts.month - 1]}${far ? ` ${parts.year}` : ''}`;
}
