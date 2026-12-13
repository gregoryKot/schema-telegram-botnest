// Fail-closed записи (решение владельца): календарь подключён и блокирует слоты,
// а занятость не прочитана — слотов нет и запись закрыта, клиенту — «напишите в Telegram».
import { ServiceUnavailableException } from '@nestjs/common';
import { BUSY_TTL_MS } from './caldav-busy-cache';
import type { CalDavHealthSnapshot } from './caldav-health';

/** Машинный код в `reason` тела 503; фронт сверяет его в shared/src/booking/calendarUnavailable.ts. */
export const CALENDAR_UNAVAILABLE = 'CALENDAR_UNAVAILABLE';

/** Порог свежести: кэш занятости перечитывает календарь раз в BUSY_TTL_MS, поэтому
 * удачное чтение старше двух TTL значит, что новых удачных чтений не было. */
export const CALENDAR_FRESH_MS = 2 * BUSY_TTL_MS;

export class CalendarUnavailableException extends ServiceUnavailableException {
  constructor() {
    super({
      statusCode: 503,
      message: 'Calendar unavailable',
      reason: CALENDAR_UNAVAILABLE,
    });
  }
}

/** Последнее чтение источника удалось и не старше CALENDAR_FRESH_MS. */
export function isFreshRead(
  lastOkAt: number | null,
  lastFailAt: number | null,
  now: number = Date.now(),
): boolean {
  if (lastOkAt === null) return false;
  if (lastFailAt !== null && lastFailAt > lastOkAt) return false;
  return now - lastOkAt <= CALENDAR_FRESH_MS;
}

const NO_READ = 'нет свежего удачного чтения';

interface ReadState {
  enabled: boolean;
  lastOkAt: number | null;
  lastFailAt: number | null;
  lastError: string | null;
}

/** Подключённые источники без свежего удачного чтения строкой; null — все читаются. */
export function staleSourcesText(
  calDavEnabled: boolean,
  s: CalDavHealthSnapshot,
  google: ReadState,
  now: number = Date.now(),
): string | null {
  const errs: string[] = [];
  if (calDavEnabled && !isFreshRead(s.lastOkAt, s.lastFailAt, now))
    errs.push(`iCloud: ${s.lastFailDetail ?? NO_READ}`);
  if (google.enabled && !isFreshRead(google.lastOkAt, google.lastFailAt, now))
    errs.push(`Google: ${google.lastError ?? NO_READ}`);
  return errs.length ? errs.join('; ') : null;
}

/** Что видит клиент, пока календарь не читается, — строка алерта владельцу. */
export function readFailureImpact(env: NodeJS.ProcessEnv = process.env) {
  return env.CALENDAR_BLOCK_SLOTS === 'true'
    ? 'Слоты на сайте скрыты и запись через сайт закрыта: клиентам предлагается написать в Telegram.'
    : 'Слоты на сайте показываются БЕЗ учёта личных встреч — клиент может занять время поверх встречи из календаря.';
}
