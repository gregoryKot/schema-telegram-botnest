// Чистая логика списка клиентов терапевта: фильтры, порядок, подписи. today —
// местный день терапевта (nextSession — его настенное время); активность — по
// календарю клиента, isActiveToday/daysSinceActive от сервера (QA 2026-10-26).
import type { TherapyClientSummary } from '../../api';
import {
  DAY_NAMES,
  isVirtualClient,
  nextSessionLabel,
} from './clientSheetHelpers';
import { clientActivityLabel } from '../../../../shared/src/therapy/clientActivity';
import { hasSessionToday, needsAttention } from '../../sections/therapistTodayModel';
import { matchesRosterSearch, plannedSession } from './rosterOrder';

// Порядок списка и метка статуса — rosterOrder (общие с сайдбаром и палитрой).
export { clientStatus, sortRoster } from './rosterOrder';

/** Фильтры «Все · Сегодня встреча · Требуют внимания · Офлайн» — те же признаки, что на «Сегодня» терапевта. */
export type RosterStatus = 'all' | 'today' | 'attention' | 'virtual';

export function filterRoster(
  clients: TherapyClientSummary[],
  query: string,
  status: RosterStatus,
): TherapyClientSummary[] {
  return clients.filter((c) => {
    if (!matchesRosterSearch(c, query)) return false;
    if (status === 'today') return hasSessionToday(c);
    if (status === 'attention') return needsAttention(c);
    if (status === 'virtual') return isVirtualClient(c);
    return true;
  });
}

/** Число клиентов на вкладке фильтра — тем же filterRoster, без поиска. */
export function rosterCounts(clients: TherapyClientSummary[]): Record<RosterStatus, number> {
  const n = (s: RosterStatus) => filterRoster(clients, '', s).length;
  return { all: clients.length, today: n('today'), attention: n('attention'), virtual: n('virtual') };
}

/** «Вт, 7 окт · 11:00», «по Вт, Чт» или null, если встреч нет. */
export function meetingLabel(c: TherapyClientSummary, today: string): string | null {
  const at = plannedSession(c, today);
  if (at) return nextSessionLabel(at) || null;
  const days = [...new Set(c.meetingDays ?? [])].sort((a, b) => ((a + 6) % 7) - ((b + 6) % 7));
  if (days.length === 0) return null;
  return `по ${days.map((d) => DAY_NAMES[d]).join(', ')}`;
}

/** Активность в строке клиента: давность по календарю клиента («активность сегодня»); у офлайн-карточки — «офлайн». */
export function rosterActivity(c: TherapyClientSummary): string {
  return clientActivityLabel(c) ?? 'офлайн';
}
