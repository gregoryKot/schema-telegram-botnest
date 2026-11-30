import { GOOGLE_ICS_TIMEOUT_MS } from '../../booking/google-ics.service';
import { caldavProbe } from './probe-caldav';
import { Probe } from './types';

/**
 * Живой GET ленты iCal основного Google-календаря (GOOGLE_CALENDAR_ICS_URL).
 * Не бросает; адрес — секрет, в detail не попадает. Нет env — не авария:
 * без ленты слоты просто не учитывают Google.
 */
export function googleIcsProbe(
  env: NodeJS.ProcessEnv = process.env,
  fetchFn: typeof fetch = fetch,
): Probe {
  return {
    id: 'googleCalendar',
    title: 'Личный календарь (Google iCal)',
    retryOnce: true, // живой запрос к стороннему хосту (Probe.retryOnce)
    async run() {
      const url = env.GOOGLE_CALENDAR_ICS_URL?.trim();
      if (!url) return { ok: true, detail: 'выключено' };
      try {
        const res = await fetchFn(url, {
          signal: AbortSignal.timeout(GOOGLE_ICS_TIMEOUT_MS),
        });
        if (!res.ok)
          return { ok: false, detail: `лента отвечает HTTP ${res.status}` };
        const head = (await res.text()).slice(0, 200);
        return head.includes('BEGIN:VCALENDAR')
          ? { ok: true, detail: 'лента читается' }
          : { ok: false, detail: 'ответ не похож на iCal (нет VCALENDAR)' };
      } catch (e) {
        const msg = ((e as Error).message ?? String(e)).split(url).join('…');
        return { ok: false, detail: msg.slice(0, 200) };
      }
    },
  };
}

/** Пробы личных календарей: iCloud и Google-лента. */
export const calendarProbes = (): Probe[] => [caldavProbe(), googleIcsProbe()];
