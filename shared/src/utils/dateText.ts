// Даты и время по-русски — единственное место: названия месяцев и форматирование
// Date (правило №3). Строки из API читают calendarDate.ts и momentDate.ts.
export const MONTHS_SHORT = [
  'янв',
  'фев',
  'мар',
  'апр',
  'мая',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];
/** Короткие в именительном — подписи сетки без числа («май», а не «мая»). */
export const MONTHS_SHORT_NOMINATIVE = [
  'янв',
  'фев',
  'мар',
  'апр',
  'май',
  'июн',
  'июл',
  'авг',
  'сен',
  'окт',
  'ноя',
  'дек',
];
export const MONTHS_GENITIVE = [
  'января',
  'февраля',
  'марта',
  'апреля',
  'мая',
  'июня',
  'июля',
  'августа',
  'сентября',
  'октября',
  'ноября',
  'декабря',
];
export const MONTHS_NOMINATIVE = [
  'январь',
  'февраль',
  'март',
  'апрель',
  'май',
  'июнь',
  'июль',
  'август',
  'сентябрь',
  'октябрь',
  'ноябрь',
  'декабрь',
];

/**
 * `Intl` с теми же опциями: для даты («7 апр.», с точкой), времени и их пары.
 * Без опций — «07.04.2026». Нечитаемый момент — «Invalid Date», без исключения.
 */
export function formatMoment(
  value: Date | number,
  options: Intl.DateTimeFormatOptions = {},
  locale = 'ru-RU',
): string {
  const ms = Number(value);
  if (Number.isNaN(ms)) return 'Invalid Date';
  return new Intl.DateTimeFormat(locale, options).format(ms);
}

/** «19:00» — в зоне `timeZone`, без неё в зоне читателя. */
export function formatClock(
  value: Date | number,
  timeZone?: string,
  locale = 'ru-RU',
): string {
  return formatMoment(
    value,
    { timeZone, hour: '2-digit', minute: '2-digit' },
    locale,
  );
}
