import { listCalendars } from '../../booking/caldav-discovery';
import { calDavHealth, CalDavFailureKind } from '../../booking/caldav-health';
import { busySkips, formatSkips } from '../../booking/caldav-parse-skips';
import { readBusy } from '../../booking/caldav-busy-read';
import { netDetail } from '../../booking/caldav-fetch-error';
import { busyQueryXml } from '../../booking/caldav-busy';
import { Probe } from './types';

/** Классификация как в caldav-busy-read.ts (401/403 — учётка, timeout/abort
 * — таймаут, остальной HTTP-статус — http, иначе сеть). Своя копия: у
 * PROPFIND (caldav-discovery.ts) и REPORT (caldav-busy-read.ts) разные
 * тексты ошибок, общий классификатор не выносили ради двух условий. */
function classify(e: unknown): { kind: CalDavFailureKind; detail: string } {
  const msg = netDetail(e);
  const detail = msg.slice(0, 200);
  if (/\s(401|403)(\s|$)/.test(msg)) return { kind: 'auth', detail };
  if (/timeout|abort/i.test(msg)) return { kind: 'timeout', detail };
  if (/PROPFIND \d/.test(msg)) return { kind: 'http', detail };
  return { kind: 'network', detail };
}

/** Деталь успеха + что разбор занятости не понял при последнем чтении слотов
 * (caldav-parse-skips.ts): проба остаётся зелёной — fail-open разбора не авария. */
const okWithSkips = (detail: string) => {
  const skips = formatSkips(busySkips.last());
  return { ok: true, detail: skips ? `${detail}; ${skips}` : detail };
};

/**
 * Живое обнаружение календарей iCloud — тот же путь, что CalDavService
 * (listCalendars). Обновляет ОБЩИЙ трекер caldav-health.ts, поэтому /stats
 * («Личный календарь») видит правду даже если между прогонами никто не
 * открывал слоты записи — регресс 2026-09-13/16 жил именно в такой тишине.
 */
export function caldavProbe(env: NodeJS.ProcessEnv = process.env): Probe {
  return {
    id: 'caldav',
    title: 'Личный календарь (iCloud)',
    retryOnce: true, // живое обнаружение календарей в iCloud (Probe.retryOnce)
    async run() {
      const id = env.APPLE_ID?.trim();
      const pass = env.APPLE_APP_PASSWORD?.trim();
      if (!id || !pass) return { ok: true, detail: 'выключено' };
      if (env.APPLE_CALDAV_URL?.trim()) {
        // Явный адрес — как и CalDavService, не проверяем его живьём здесь:
        // тот же best-effort, что у getBase() в caldav.service.ts.
        return okWithSkips(
          'используется явный APPLE_CALDAV_URL — автообнаружение пропущено',
        );
      }
      const auth = 'Basic ' + Buffer.from(`${id}:${pass}`).toString('base64');
      try {
        const cals = await listCalendars(auth);
        if (cals.length === 0) {
          calDavHealth.noteFailure(
            'empty',
            'самопроверка: обнаружение не нашло ни одного календаря',
          );
          return {
            ok: false,
            detail: 'обнаружение не нашло ни одного календаря',
          };
        }
        // Обнаружение идёт через caldav.icloud.com, а чтение — на партиционный
        // хост календаря: без REPORT проба зеленела при сломанном чтении.
        const now = new Date();
        const body = busyQueryXml(now, new Date(now.getTime() + 86_400_000));
        for (const c of cals) {
          const r = await readBusy(c.url, auth, body);
          if (r.ok) continue;
          calDavHealth.noteFailure(r.kind, r.detail);
          return { ok: false, detail: `чтение: ${r.detail}`.slice(0, 200) };
        }
        calDavHealth.noteSuccess();
        return okWithSkips(`найдено календарей: ${cals.length}`);
      } catch (e) {
        const { kind, detail } = classify(e);
        calDavHealth.noteFailure(kind, detail);
        return { ok: false, detail };
      }
    },
  };
}
