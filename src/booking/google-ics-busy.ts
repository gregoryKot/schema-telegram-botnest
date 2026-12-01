// Занятость из ленты iCal Google Calendar («Секретный адрес в формате iCal»).
// Разбор — ical.js, не руками: RRULE, EXDATE, RECURRENCE-ID, VTIMEZONE.
// Время не занимают: STATUS:CANCELLED и TRANSP:TRANSPARENT (у Google так
// приходят весь день по умолчанию и отменённые инстансы повторов).
// Повторения разворачиваются только в окне запроса. Fail-open на событие:
// кривое пропускается и считается, лента не роняется.
import ICAL from 'ical.js';
import { Interval } from './caldav-busy';

const HOUR_MS = 3_600_000;
// Предохранитель от бесконечного правила без UNTIL, начатого давно.
const MAX_ITERATIONS = 20_000;

type Vevent = InstanceType<typeof ICAL.Component>;

export interface IcsParseResult {
  intervals: Interval[];
  /** События, которые не удалось разобрать (пропущены). */
  skipped: number;
}

const isBusy = (vevent: Vevent): boolean =>
  vevent.getFirstPropertyValue('status') !== 'CANCELLED' &&
  vevent.getFirstPropertyValue('transp') !== 'TRANSPARENT';

/** Конец без DTEND/DURATION: весь день — сутки (ical.js), со временем — час. */
function spanMs(ev: InstanceType<typeof ICAL.Event>): number {
  const ms = ev.duration.toSeconds() * 1000;
  return ms > 0 ? ms : HOUR_MS;
}

/** Весь день — полночь UTC (как в caldav-busy.ts), со временем — момент. */
const toDate = (t: InstanceType<typeof ICAL.Time>): Date =>
  t.isDate ? new Date(Date.UTC(t.year, t.month - 1, t.day)) : t.toJSDate();

const overlaps = (s: Date, e: Date, from: Date, to: Date): boolean =>
  s < to && e > from;

export function parseIcsBusy(
  ics: string,
  from: Date,
  to: Date,
): IcsParseResult {
  const intervals: Interval[] = [];
  let skipped = 0;
  const jcal = ICAL.parse(ics) as unknown[];
  const root = new ICAL.Component(jcal);
  for (const tz of root.getAllSubcomponents('vtimezone')) {
    ICAL.TimezoneService.register(new ICAL.Timezone(tz));
  }
  const push = (vevent: Vevent, start: Date, end: Date) => {
    if (!overlaps(start, end, from, to)) return;
    const summary = String(vevent.getFirstPropertyValue('summary') ?? '');
    intervals.push({ start, end, ...(summary ? { summary } : {}) });
  };

  const overridden = new Map<string, Set<number>>(); // uid → начала исходных инстансов
  const masters: Vevent[] = [];
  const events = root.getAllSubcomponents('vevent');
  // Переопределённые инстансы — отдельные события со своим временем (могут
  // быть перенесены в окно или из него), поэтому берутся напрямую.
  for (const vevent of events) {
    try {
      if (!vevent.hasProperty('recurrence-id')) {
        masters.push(vevent);
        continue;
      }
      const uid = String(vevent.getFirstPropertyValue('uid'));
      const ev = new ICAL.Event(vevent);
      const set = overridden.get(uid) ?? new Set<number>();
      set.add(ev.recurrenceId.toJSDate().getTime());
      overridden.set(uid, set);
      if (!isBusy(vevent)) continue;
      const start = toDate(ev.startDate);
      push(vevent, start, new Date(start.getTime() + spanMs(ev)));
    } catch {
      skipped += 1;
    }
  }

  for (const vevent of masters) {
    try {
      if (!isBusy(vevent)) continue;
      const ev = new ICAL.Event(vevent);
      const span = spanMs(ev);
      if (!ev.isRecurring()) {
        const start = toDate(ev.startDate);
        push(vevent, start, new Date(start.getTime() + span));
        continue;
      }
      const skip = overridden.get(ev.uid);
      const it = ev.iterator();
      for (
        let i = 0, t = it.next();
        t && i < MAX_ITERATIONS;
        i++, t = it.next()
      ) {
        const start = toDate(t);
        if (start >= to) break;
        if (skip?.has(t.toJSDate().getTime())) continue;
        push(vevent, start, new Date(start.getTime() + span));
      }
    } catch {
      skipped += 1;
    }
  }
  return { intervals, skipped };
}
