import type { UserTask } from '../../api';
import { momentDayKey } from '../../../../shared/src/utils/momentDate';
import { shiftCalendarDay } from '../../../../shared/src/utils/calendarDate';
import { isOpenStatus, orderTasks, taskStatus } from './taskModel';

export interface TasksSplit {
  /** Ждут клиента — на цветном листе. */
  open: UserTask[];
  /** Выполненные и «не вышло» — в свёртке. */
  closed: UserTask[];
  /** Выполнено за последние 30 дней — строка статуса. */
  doneMonth: number;
  /** День последнего закрытия (YYYY-MM-DD) — подпись свёртки; нет дат — null. */
  lastClosed: string | null;
}

/** Делит задания вкладки на активные и закрытые (порядок — orderTasks) и считает строку статуса. */
export function splitTasks(tasks: UserTask[], today: string): TasksSplit {
  const ordered = orderTasks(tasks, today);
  const open = ordered.filter((t) => isOpenStatus(taskStatus(t, today)));
  const closed = ordered.filter((t) => !isOpenStatus(taskStatus(t, today)));
  const monthAgo = shiftCalendarDay(today, -30);
  const days = closed.flatMap((t) => (t.completedAt ? [{ day: momentDayKey(t.completedAt), done: t.done === true }] : []));
  const doneMonth = days.filter((d) => d.done && d.day > monthAgo).length;
  const lastClosed = days.reduce<string | null>((m, d) => (m === null || d.day > m ? d.day : m), null);
  return { open, closed, doneMonth, lastClosed };
}
