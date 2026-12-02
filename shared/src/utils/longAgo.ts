// Давность давней даты сроком: «назначено 7 мая» через полгода читается хуже, чем «7 месяцев назад».
import { calendarDaysAgo } from './calendarAgo';
import { dateStringParts } from './calendarDate';
import { pluralRu } from './pluralRu';

/** С какой давности дата читается хуже срока: «назначено 7 мая» → «… · 7 месяцев назад». */
export const LONG_AGO_DAYS = 30;

/** «месяц назад» / «7 месяцев назад» / «2 года назад» для дня старше LONG_AGO_DAYS; свежий день или мусор — ''. */
export function longAgoLabel(day: string, today: string): string {
  const from = dateStringParts(day);
  const to = dateStringParts(today);
  if (!from || !to || !(calendarDaysAgo(day, today) >= LONG_AGO_DAYS))
    return '';
  // Полные календарные месяцы; 30 дней через короткий февраль — всё равно «месяц».
  const months = Math.max(
    1,
    (to.year - from.year) * 12 +
      (to.month - from.month) -
      (to.day < from.day ? 1 : 0),
  );
  const years = Math.floor(months / 12);
  if (years >= 1)
    return years === 1
      ? 'год назад'
      : `${years} ${pluralRu(years, 'год', 'года', 'лет')} назад`;
  return months === 1
    ? 'месяц назад'
    : `${months} ${pluralRu(months, 'месяц', 'месяца', 'месяцев')} назад`;
}
