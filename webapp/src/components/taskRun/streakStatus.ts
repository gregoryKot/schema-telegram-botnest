import type { UserTask } from '../../api';
import { pluralRu } from '../../../../shared/src/utils/pluralRu';
import { taskProgressLabel } from '../../../../shared/src/tasks/taskProgress';

export type StreakStatus =
  | { kind: 'finished' }
  /** counted — засчитан ли сегодняшний день; undefined — сервер не сказал. */
  | { kind: 'progress'; counted?: boolean; text: string };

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
  const rest = `${pluralRu(left, 'остался', 'осталось', 'осталось')} ${left}`;
  return { kind: 'progress', counted: task.doneToday, text: `${label}, ${rest}.` };
}
