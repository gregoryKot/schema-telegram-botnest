import { createContext, useContext } from 'react';
import type { UserTask } from '../../api';

// Экран открыт из задания: название и итог рисуют общие шапки и «лист готово»,
// а не каждый экран. null — обычное открытие из меню, плиток, библиотеки.
export interface TaskRun {
  task: UserTask;
  /** Отметка обычного задания: ждём ответа / сервер принял / не вышло. */
  result: 'idle' | 'pending' | 'ok' | 'failed';
  retry?: () => void;
}

export const TaskRunContext = createContext<TaskRun | null>(null);

export const useTaskRun = (): TaskRun | null => useContext(TaskRunContext);

export const idleRun = (task: UserTask): TaskRun => ({ task, result: 'idle' });
