import type { UserTask } from '../../api';
import { isOpenStatus, orderTasks, taskMeta, taskStatus, type TaskStatus } from './taskModel';

/** Сколько закрытых заданий видно сразу под активными; остальные — за «ещё N». */
export const CLOSED_SHOWN = 3;

export interface TasksSplit {
  /** Ждут клиента. */
  open: UserTask[];
  /** Выполненные и «не вышло», свежие закрытия выше. */
  closed: UserTask[];
}

/** Делит задания вкладки на активные (порядок — orderTasks) и закрытые (свежее закрытие выше, без даты — в конце). */
export function splitTasks(tasks: UserTask[], today: string): TasksSplit {
  const ordered = orderTasks(tasks, today);
  const open = ordered.filter((t) => isOpenStatus(taskStatus(t, today)));
  const closed = ordered.filter((t) => !isOpenStatus(taskStatus(t, today))).sort((a, b) => (b.completedAt ?? '').localeCompare(a.completedAt ?? ''));
  return { open, closed };
}

/** Правая подпись строки задания в «бланке»: срок или когда закрыто; у просроченного — «срок прошёл 2 дек». */
export function taskDueLabel(t: UserTask, status: TaskStatus, today: string): string {
  const meta = taskMeta(t, status, today);
  return status === 'overdue' ? `срок прошёл ${meta.replace(/^до /, '')}` : meta;
}
