import type { UserTask } from '../../api';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { taskProgressLabel } from '../../../../shared/src/tasks/taskProgress';

export type StreakStatus =
  | { kind: 'finished' }
  | { kind: 'progress'; text: string };

/**
 * Что сервер говорит о задании после сохранения; null — сказать нечего.
 * `progress` свежее, чем `done`: серию сервер закрывает без ожидания.
 */
export function streakStatus(id: number, open: readonly UserTask[], history: readonly UserTask[]): StreakStatus | null {
  const task = open.find(t => t.id === id);
  if (!task) return history.some(t => t.id === id && t.done === true) ? { kind: 'finished' } : null;
  const label = taskProgressLabel(task);
  if (!label || !task.targetDays || task.progress === undefined) return null;
  const left = task.targetDays - task.progress;
  if (left <= 0) return { kind: 'finished' };
  const rest = `${pluralRu(left, 'Остался', 'Осталось', 'Осталось')} ${left} ${pluralRu(left, 'день', 'дня', 'дней')}.`;
  const today = task.doneToday === false ? ' Сегодняшний день в серии пока не отмечен.' : '';
  return { kind: 'progress', text: `${label}. ${rest}${today}` };
}
