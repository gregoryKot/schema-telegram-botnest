// Задания на «Обзоре»: несделанные и сделанные за последнюю неделю.
import type { UserTask } from '../../../../shared/src/apiTypes';
import { isOpenStatus, orderTasks, taskStatus } from '../../../../shared/src/tasks/taskStatus';
import { shiftCalendarDay } from '../../../../shared/src/utils/calendarDate';
import { momentDayKey } from '../../../../shared/src/utils/momentDate';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';

export const TASK_ROWS = 5;
const RECENT_DONE_DAYS = 7;

/** Строки блока: несделанные (просроченные выше), затем сделанные за неделю, свежие выше; openCount — число несделанных,
 *  overdueCount — сколько из них просрочено. */
export function overviewTasks(tasks: readonly UserTask[], today: string): { openCount: number; overdueCount: number; rows: UserTask[] } {
  const open = orderTasks(tasks.filter((t) => isOpenStatus(taskStatus(t, today))), today);
  const from = shiftCalendarDay(today, -RECENT_DONE_DAYS);
  const done = tasks
    .filter((t) => t.done === true && !!t.completedAt && momentDayKey(t.completedAt) >= from)
    .sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  const overdueCount = open.filter((t) => taskStatus(t, today) === 'overdue').length;
  return { openCount: open.length, overdueCount, rows: [...open, ...done] };
}

/** Подпись «ещё N» под пятью строками: скрыты одни сделанные — так и сказано, иначе число спорит с «Задания · 5». */
export const moreLabel = (hidden: number, done: number) => `ещё ${hidden}${hidden <= done ? ` ${pluralRu(hidden, 'сделанное', 'сделанных', 'сделанных')}` : ''}`;
