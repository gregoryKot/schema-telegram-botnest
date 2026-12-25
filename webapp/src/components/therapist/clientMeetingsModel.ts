import type { TherapyClientSummary } from '../../api';
import { upcomingSession } from '../../../../shared/src/therapy/upcomingSession';
import { todayStr } from '../../utils/format';
import { nextSessionLabel } from './clientSheetHelpers';
import { sessionRelative } from './sessionRelative';

/** Ни ближайшей сессии, ни дней встреч, ни даты начала — блоку «Встречи» нечего показать. */
export function meetingsEmpty(c: Pick<TherapyClientSummary, 'nextSession' | 'meetingDays' | 'therapyStartDate'>): boolean {
  const days = c.meetingDays ?? [];
  return !upcomingSession(c.nextSession, days) && days.length === 0 && !c.therapyStartDate;
}

/** Eyebrow шапки для встречи `YYYY-MM-DD[THH:mm]`: «Сегодня в 18:00», «Завтра в …», дальше — «Пт, 1 янв в …». */
export function meetingEyebrow(at: string, today: string = todayStr()): string {
  const day = at.slice(0, 10);
  const time = at.split('T')[1]?.slice(0, 5);
  const rel = sessionRelative(day, today);
  const head = rel === 'сегодня' ? 'Сегодня' : rel === 'завтра' ? 'Завтра' : nextSessionLabel(day);
  return time ? `${head} в ${time}` : head;
}
