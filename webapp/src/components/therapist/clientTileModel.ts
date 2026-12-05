// Одна строка на плитке клиента (клиенты и «Сегодня»): когда встреча; у молчащего — сначала сколько молчит.
// «Остальные клиенты» «Сегодня» — кого выше на экране нет.
import type { TherapyClientSummary } from '../../api';
import { fmtDate } from '../../../../shared/src/utils/format';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { hasSessionToday, needsAttention, sessionTime } from '../../sections/therapistTodayModel';
import { meetingLabel } from './rosterModel';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';

/** «Сегодня, 11:00», «Ср 9 дек, 16:00», «по Вт, Чт»; встреч нет — null. */
export function tileWhen(c: TherapyClientSummary, today: string): string | null {
  if (hasSessionToday(c)) {
    const time = sessionTime(c);
    return time ? `Сегодня, ${time}` : 'Сегодня';
  }
  const label = meetingLabel(c, today);
  return label ? label.replace(/^(\S+), /, '$1 ').replace(' · ', ', ') : null;
}

/** «Не заходит 9 дней»; без отметок — «Отметок пока нет»; без числа дней — «Не заходит с 20 нояб.». */
export function tileSilence(c: TherapyClientSummary): string {
  if (!c.lastActiveDate) return 'Отметок пока нет';
  const n = c.daysSinceActive;
  return n != null ? `Не заходит ${n}\u00a0${pluralRu(n, 'день', 'дня', 'дней')}` : `Не заходит с ${fmtDate(c.lastActiveDate)}`;
}

const lowerFirst = (s: string) => s.charAt(0).toLowerCase() + s.slice(1);

/** Строка плитки: `alert` — молчание (цветом предупреждения), `when` — встреча; у молчащего после «·» со строчной. */
export function tileLine(c: TherapyClientSummary, today: string): { alert: string | null; when: string | null } {
  const when = tileWhen(c, today);
  if (isVirtualClient(c) || !needsAttention(c)) return { alert: null, when: when ?? 'Встреча не назначена' };
  return { alert: tileSilence(c), when: when && lowerFirst(when) };
}

/** «Остальные клиенты» «Сегодня»: без тех, у кого сессия сегодня или кто требует внимания (они выше). */
export const todayRest = (clients: TherapyClientSummary[]): TherapyClientSummary[] =>
  clients.filter((c) => !hasSessionToday(c) && (isVirtualClient(c) || !needsAttention(c)));

/** Сессия прошла, когда с её начала прошёл час; время — «HH:MM» в зоне терапевта, как sessionTime. */
export function sessionPast(time: string, now: string): boolean {
  const min = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3, 5));
  return /^\d\d:\d\d/.test(time) && /^\d\d:\d\d/.test(now) && min(now) - min(time) >= 60;
}
