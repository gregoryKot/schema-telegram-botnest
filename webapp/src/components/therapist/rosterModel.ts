// Чистая логика списка клиентов терапевта: фильтры, порядок, подписи. today —
// местный день терапевта (nextSession — его настенное время); активность — по
// календарю клиента, isActiveToday/daysSinceActive от сервера (QA 2026-10-26).
import type { TherapyClientSummary } from '../../api';
import { SCHEMA_DOMAINS } from '../../schemaTherapyData';
import {
  DAY_NAMES,
  isVirtualClient,
  nextSessionLabel,
} from './clientSheetHelpers';
import { clientActivityLabel } from '../../../../shared/src/therapy/clientActivity';
import { fmtDateFull } from '../../../../shared/src/utils/format';
import { moreLabel } from '../../../../shared/src/utils/moreLabel';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { hasSessionToday, needsAttention, sessionTime } from '../../sections/therapistTodayModel';
import { matchesRosterSearch, plannedSession } from './rosterOrder';

// Порядок списка и метка статуса — rosterOrder (общие с сайдбаром и палитрой).
export { clientStatus, sortRoster } from './rosterOrder';

/** Фильтры «Все · Сегодня встреча · Требуют внимания · Офлайн» — те же признаки, что на «Сегодня» терапевта. */
export type RosterStatus = 'all' | 'today' | 'attention' | 'virtual';

/** Состояние листа клиента: от него оттенок бумаги и знак (ROSTER_LOOK). */
export type RosterTone = 'active' | 'attention' | 'offline';
export const rosterTone = (c: TherapyClientSummary): RosterTone =>
  isVirtualClient(c) ? 'offline' : needsAttention(c) ? 'attention' : 'active';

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

/** Ближайшая встреча на листе клиента: «Встреча сегодня · 15:00», «Вт, 1 дек · 10:00», «по Чт» или «Встреча не назначена». */
export function rosterMeeting(c: TherapyClientSummary, today: string): { text: string; today: boolean } {
  if (hasSessionToday(c)) {
    const time = sessionTime(c);
    return { text: time ? `Встреча сегодня\u00a0· ${time}` : 'Встреча сегодня', today: true };
  }
  return { text: meetingLabel(c, today) ?? 'Встреча не назначена', today: false };
}

/** Активность и серия: «активность сегодня · 12 дней подряд»; серия короче двух дней не пишется. */
export function rosterActivityLine(c: TherapyClientSummary): string {
  const streak = c.streak >= 2 ? `\u00a0· ${c.streak}\u00a0${pluralRu(c.streak, 'день', 'дня', 'дней')} подряд` : '';
  return `${rosterActivity(c)}${streak}`;
}

/** Сколько молчит клиент «Требуют внимания»: «не заходит с 20 ноября · 9 дней»; записей не было — «отметок пока нет». */
export function rosterSilence(c: TherapyClientSummary): string {
  if (!c.lastActiveDate) return 'отметок пока нет';
  const since = `не заходит с ${fmtDateFull(c.lastActiveDate)}`;
  const n = c.daysSinceActive;
  return n != null ? `${since}\u00a0· ${n}\u00a0${pluralRu(n, 'день', 'дня', 'дней')}` : since;
}

/** Схемы строкой (К31): до двух — именем до «/», остальные — «ещё N»; неизвестные id пропускаем. */
export function rosterSchemas(schemaIds: string[]): string {
  const ids = new Set(schemaIds);
  const names = SCHEMA_DOMAINS.flatMap((d) => d.schemas.filter((s) => ids.has(s.id)).map((s) => s.name.split(' / ')[0]));
  return (names.length <= 2 ? names : [...names.slice(0, 2), moreLabel(names.length - 2)]).join('\u00a0· ');
}
