// Чистые вычисления экрана «Сегодня» кабинета терапевта из TherapyClientSummary:
// счётчики (активность — по календарю КЛИЕНТА: daysSinceActive и todayIndex
// считает сервер); сессии — по местному дню терапевта (QA 2026-10-26).
import type { TherapyClientSummary } from '../api';
import { momentDayKey, momentTime, todayStr } from '../utils/format';
import { upcomingSession } from '../../../shared/src/therapy/upcomingSession';
import { isVirtualClient } from '../../../shared/src/therapy/clientSheetHelpers';
import { needsAttention } from '../components/therapist/rosterOrder';

// Признак «Требуют внимания» живёт в rosterOrder: им же упорядочен список клиентов.
export { ATTENTION_DAYS, daysSinceActive, needsAttention } from '../components/therapist/rosterOrder';

/** Встреча сегодня — по МЕСТНОМУ дню терапевта (правило №25): встреча — момент
 *  (datetime-local без зоны), по UTC в МСК 00–03 «сегодня» показывало вчерашние. */
const sessionToday = (c: TherapyClientSummary): string | null => {
  const today = todayStr();
  const at = upcomingSession(c.nextSession, c.meetingDays, today);
  return at && momentDayKey(at) === today ? at : null;
};
export const hasSessionToday = (c: TherapyClientSummary): boolean => sessionToday(c) !== null;
/** HH:MM сегодняшней встречи в зоне терапевта; без времени или не сегодня — ''. */
export const sessionTime = (c: TherapyClientSummary): string => momentTime(sessionToday(c) ?? '');

/** Сессии сегодня по времени; без времени — в конце. */
export function sessionsTodaySorted(clients: TherapyClientSummary[]): TherapyClientSummary[] {
  return clients
    .filter(hasSessionToday)
    .sort((a, b) => (sessionTime(a) || '99:99').localeCompare(sessionTime(b) || '99:99'));
}

/** Клиенты с аккаунтом: у офлайн-клиента активности не бывает, и он не входит ни
 *  в «Активны N / M», ни в «Требуют внимания», ни в «Активность клиентов» (QA 2026-11). */
export const trackedClients = (clients: TherapyClientSummary[]): TherapyClientSummary[] =>
  clients.filter(c => !isVirtualClient(c));

export interface TodayCounts { active: number; total: number; sessions: number; attention: number }

/** Сессии — по всем клиентам (встреча с офлайн-клиентом настоящая), остальное — по trackedClients. */
export function todayCounts(clients: TherapyClientSummary[]): TodayCounts {
  const tracked = trackedClients(clients);
  return {
    active: tracked.filter(c => c.todayIndex != null).length,
    total: tracked.length,
    sessions: clients.filter(hasSessionToday).length,
    attention: tracked.filter(needsAttention).length,
  };
}
