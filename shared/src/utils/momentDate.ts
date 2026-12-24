// Момент времени показывается в зоне читателя: `iso.slice()` даёт гринвичские день и время.
// «Сегодня ли» — по местному дню; дню, посчитанному сервером в UTC, нужен todayCalendarDate.
import { isCalendarDate } from './calendarDate';
import { calendarAgoLabel } from './calendarAgo';
import { fmtDate, localDateStr, todayStr } from './format';
import { formatClock } from './dateText';

/**
 * `YYYY-MM-DD` строки в её собственной системе координат: календарный день
 * возвращается как есть (он уже UTC), момент — днём зоны читателя.
 * Нечитаемая строка — пустая, не «Invalid Date».
 */
export function momentDayKey(value: string): string {
  if (isCalendarDate(value)) return value;
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) return '';
  return localDateStr(new Date(ms));
}

/**
 * Сегодня ли эта строка у того, кто смотрит: момент — его днём, календарный
 * день — как есть; оба сверяются с его местным «сегодня».
 */
export function momentIsToday(value: string, now: Date = new Date()): boolean {
  const key = momentDayKey(value);
  return key !== '' && key === todayStr(now);
}

/** Подпись дня: «Сегодня» либо дата («18 сен»). Нечитаемая строка — пустая. */
export function momentDayLabel(value: string): string {
  if (momentIsToday(value)) return 'Сегодня';
  const key = momentDayKey(value);
  return key ? fmtDate(key) : '';
}

/**
 * Давность у того, кто смотрит: «сегодня» / «вчера» / «N дн. назад» / «3 авг» —
 * календарными днями его зоны, а не сутками по 24 ч (вчерашняя вечерняя запись
 * утром — «вчера»). Нечитаемая строка — пустая.
 */
export function fmtAgo(value: string): string {
  const day = momentDayKey(value);
  return day ? calendarAgoLabel(day, todayStr()) : '';
}

/**
 * Время момента в зоне читателя — «22:30», а не гринвичский срез.
 * У календарного дня времени нет, поэтому для него — пустая строка.
 */
export function momentTime(value: string): string {
  if (isCalendarDate(value)) return '';
  const ms = Date.parse(value);
  if (Number.isNaN(ms)) return '';
  return formatClock(ms);
}
