// Календарь владельца не прочитан — сервер не отдаёт слоты и не записывает
// (503 с reason, src/booking/calendar-unavailable.ts): экран записи зовёт в Telegram.
export const CALENDAR_UNAVAILABLE = 'CALENDAR_UNAVAILABLE';

/** Отказ «занятость не проверить»: ApiError со статусом 503 и reason CALENDAR_UNAVAILABLE. */
export function isCalendarUnavailable(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as { status?: unknown; reason?: unknown };
  return e.status === 503 && e.reason === CALENDAR_UNAVAILABLE;
}
