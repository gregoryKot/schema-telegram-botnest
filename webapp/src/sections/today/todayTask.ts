// Какое задание терапевта показывать на «Сегодня» и что о нём сказать — чистая логика.
import type { UserTask } from '../../api';
import { fmtDateFull } from '../../utils/format';
import { taskRoute } from '../../../../shared/src/tasks/taskRoute';
import { taskStatus } from '../../../../shared/src/tasks/taskStatus';
import { taskProgressLabel } from '../../../../shared/src/tasks/taskProgress';

/** Ближний срок — первым, без срока — последними, при равенстве старшее. */
const byUrgency = (a: UserTask, b: UserTask) =>
  (a.dueDate?.slice(0, 10) ?? '9999').localeCompare(b.dueDate?.slice(0, 10) ?? '9999')
  || a.createdAt.localeCompare(b.createdAt) || a.id - b.id;

// «Сделано сегодня» — серия ждёт завтра; 'none' — ни открыть, ни закрыть; former — от терапевта, с которым связи больше нет.
export const pickTodayTask = (tasks: readonly UserTask[], former: ReadonlySet<number> = new Set()): UserTask | null =>
  tasks.filter(t => t.assignedBy !== null && !former.has(t.id) && t.done === null && !t.doneToday && taskRoute(t).kind !== 'none')
    .sort(byUrgency)[0] ?? null;

/** Остальные задания терапевта, которые человек увидит в списке. */
export const otherTasksCount = (tasks: readonly UserTask[], shownId: number): number =>
  tasks.filter(t => t.assignedBy !== null && t.id !== shownId).length;

const WEEKDAY_GENITIVE = ['воскресенья', 'понедельника', 'вторника', 'среды', 'четверга', 'пятницы', 'субботы'];

/** Подпись под названием: у серии — прогресс, иначе срок; прошедший назван прямо. */
export function todayTaskMeta(task: UserTask, today: string): string {
  if (taskRoute(task).kind === 'self') return [dueText(task, today), /запи(ши|шите|сать|сывать|сывай|сывайте)(?![а-яё])/i.test(task.text) ? 'Писать — в «Дневнике» или на бумаге; здесь только отметка «Готово»' : 'Отметить, когда сделано'].filter(Boolean).join('\n');
  const progress = taskProgressLabel(task);
  return progress ?? dueText(task, today);
}

function dueText(task: UserTask, today: string): string {
  if (!task.dueDate) return '';
  const day = task.dueDate.slice(0, 10);
  const weekday = WEEKDAY_GENITIVE[new Date(`${day}T00:00:00Z`).getUTCDay()];
  const head = taskStatus(task, today) === 'overdue' ? 'срок был до' : 'до';
  return `${head} ${weekday}, ${fmtDateFull(day)}`;
}
