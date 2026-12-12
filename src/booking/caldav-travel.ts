// Что ещё, кроме DTSTART/DTEND, меняет занятость по VEVENT из iCloud:
// «Время в пути» Календаря iPhone и пометка «это событие брони, его писали мы».
import type { Interval } from './caldav-busy';
import { DURATION_RE, ownProps } from './caldav-event-end';
import { readSummary } from './caldav-summary';

const MIN_MS = 60_000;
const DAY_MS = 24 * 60 * MIN_MS;

/** «Время в пути» (X-APPLE-TRAVEL-DURATION, dur-value) в мс; 0 — нет или мусор.
 * Потолок — сутки: мусорное значение не съест неделю слотов. */
export function travelMs(ev: string): number {
  const raw = ownProps(ev).match(
    /(?:^|\n)X-APPLE-TRAVEL-DURATION(?:;[^:\n]*)?:([^\r\n]+)/,
  )?.[1];
  const p = raw?.trim().match(DURATION_RE);
  if (!p) return 0;
  const [, w, d, h, mi, s] = p.map((x) => (x === undefined ? 0 : +x));
  const ms = (w * 7 + d) * DAY_MS + ((h * 60 + mi) * 60 + s) * 1000;
  return Math.min(ms, DAY_MS);
}

/** Событие брони, которое пишет наш код (caldav-owner-event.ts, booking-ics.ts):
 * UID в домене schemehappens.ru. Клиентская встреча — зазор после неё не нужен. */
export function isBookingEvent(ev: string): boolean {
  const uid = ownProps(ev).match(/(?:^|\n)UID(?:;[^:\n]*)?:([^\r\n]+)/)?.[1];
  return !!uid && /@schemehappens\.ru$/i.test(uid.trim());
}

/** Интервал занятости: начало раньше на время в пути, SUMMARY, пометка брони. */
export function busyInterval(ev: string, start: Date, end: Date): Interval {
  const summary = readSummary(ev);
  return {
    start: new Date(start.getTime() - travelMs(ev)),
    end,
    ...(summary ? { summary } : {}),
    ...(isBookingEvent(ev) ? { booking: true as const } : {}),
  };
}
