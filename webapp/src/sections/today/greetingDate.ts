/** «воскресенье, 18 октября» — дата в шапке «Сегодня» терапевта. */
import { formatMoment } from '../../../../shared/src/utils/dateText';
export function formatGreetingDate(now: Date = new Date()): string {
  const dow = formatMoment(now, { weekday: 'long' });
  const date = formatMoment(now, { day: 'numeric', month: 'long' });
  return `${dow}, ${date}`;
}
