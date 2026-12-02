import type { TherapyClientSummary } from '../../api';
import { upcomingSession } from '../../../../shared/src/therapy/upcomingSession';

/** Ни ближайшей сессии, ни дней встреч, ни даты начала — блоку «Встречи» нечего показать. */
export function meetingsEmpty(c: Pick<TherapyClientSummary, 'nextSession' | 'meetingDays' | 'therapyStartDate'>): boolean {
  const days = c.meetingDays ?? [];
  return !upcomingSession(c.nextSession, days) && days.length === 0 && !c.therapyStartDate;
}
