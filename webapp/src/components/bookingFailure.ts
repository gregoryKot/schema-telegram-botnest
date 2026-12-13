import { ApiError } from '../apiClient';
import { reportClientError } from '../api';
import { isCalendarUnavailable } from '../../../shared/src/booking/calendarUnavailable';

// Исход неудачной отправки формы записи — по ответу сервера, а не одной фразой
// «возможно, время заняли» на любой сбой (инцидент 2026-09-13):
//   taken    — слот занят/недоступен, выбрать другой поможет (409 или 400);
//   calendar — занятость не проверить (503 CALENDAR_UNAVAILABLE): CALENDAR_DOWN_LEAD и Telegram;
//   error    — сбой у нас или сети: заявка НЕ сохранилась, отчёт наверх. Исхода «контакт не найден» нет (security#19).
export type BookingFailure = 'taken' | 'error' | 'calendar';

export const CALENDAR_DOWN_LEAD = 'Сейчас не получается проверить свободное время.';

export function classifyBookingFailure(err: unknown): BookingFailure {
  if (isCalendarUnavailable(err)) return 'calendar';
  if (err instanceof ApiError && (err.status === 409 || err.status === 400)) return 'taken';
  return 'error';
}

/** Классифицирует отказ и, если это наш сбой, сообщает о нём наверх. */
export function handleBookingFailure(err: unknown): BookingFailure {
  const kind = classifyBookingFailure(err);
  if (kind === 'error') {
    reportClientError({ message: 'booking submit failed', section: 'booking', error: err });
  }
  return kind;
}
