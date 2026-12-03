import { calendarDaysAgo } from '../../../../shared/src/utils/calendarAgo';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { todayStr } from '../../utils/format';

/** «сегодня» / «завтра» / «послезавтра» / «через N дней» для встречи (`YYYY-MM-DD[THH:mm]`): день — настенный,
 *  «сегодня» — местный день смотрящего, как в upcomingSession; прошедшая или нечитаемая — ''. */
export function sessionRelative(at: string, today: string = todayStr()): string {
  const ahead = calendarDaysAgo(today, at.slice(0, 10));
  if (Number.isNaN(ahead) || ahead < 0) return '';
  if (ahead === 0) return 'сегодня';
  if (ahead === 1) return 'завтра';
  if (ahead === 2) return 'послезавтра';
  return `через ${ahead} ${pluralRu(ahead, 'день', 'дня', 'дней')}`;
}
