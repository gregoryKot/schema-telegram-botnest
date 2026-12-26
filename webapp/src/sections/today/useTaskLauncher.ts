import { useCallback, useLayoutEffect, useRef, useState } from 'react';
import type { UserTask } from '../../api';
import { taskRoute } from '../../../../shared/src/tasks/taskRoute';
import { EXERCISE_OF, type OpenExercise } from './openExercise';
import { useTaskMark, type Launch } from './useTaskMark';

export type { OpenExercise };

/** Серию двигает только запись своего типа: форма сразу с её тегом. */
const DIARY_TAG: Partial<Record<string, 'mode' | 'schema'>> = { mode_diary: 'mode', schema_diary: 'schema' };

// Запуск задания и упражнений поверх экрана — один на «Задания» и «Практику».
// Куда ведёт задание, решает shared/taskRoute; здесь — только состояние экрана.

export interface TaskLauncherDeps {
  /** `task` — открыто из задания: трекер и «колесо» покажут его название. */
  onOpenTracker: (task?: UserTask) => void;
  onOpenChildhoodWheel: (task?: UserTask) => void;
  /** Отметить обычное задание; true — сервер принял. */
  onTaskDone: (taskId: number) => Promise<boolean>;
}

export function useTaskLauncher(deps: TaskLauncherDeps) {
  const [open, setOpen] = useState<OpenExercise | null>(null);
  // Упражнение из библиотеки сбрасывает задание: иначе сделанное «просто так» закрыло бы его.
  const [launch, setLaunch] = useState<Launch | null>(null);
  // Свежие колбэки без пересоздания openTask (рефы — в эффекте: react-hooks/refs).
  const depsRef = useRef(deps);
  useLayoutEffect(() => { depsRef.current = deps; });

  const openExercise = useCallback((ex: OpenExercise) => {
    setLaunch(null);
    setOpen(ex);
  }, []);

  const openTask = useCallback((task: UserTask) => {
    const route = taskRoute(task);
    const d = depsRef.current;
    const show = (ex: OpenExercise) => { setLaunch({ task }); setOpen(ex); };
    switch (route.kind) {
      case 'diary': show({ ex: 'diary', tag: DIARY_TAG[task.type] }); return;
      case 'tracker': d.onOpenTracker(task); return;
      case 'childhood_wheel': d.onOpenChildhoodWheel(task); return;
      case 'exercise': show({ ex: EXERCISE_OF[route.exercise] }); return;
      case 'schema':
      case 'mode': show({ ex: route.kind, id: route.id }); return;
      // Тест закроет сервер по сохранённому итогу; список — по сигналу tasksChanged.
      case 'ysq': show({ ex: 'ysq' }); return;
      // «Своё задание» закрывается кнопкой «Готово», открывать нечего.
      default: return;
    }
  }, []);

  const close = useCallback(() => {
    setLaunch(null);
    setOpen(null);
  }, []);

  const onTaskDone = useCallback((id: number) => depsRef.current.onTaskDone(id), []);
  const { run, complete, saveFailed } = useTaskMark(launch, onTaskDone);

  return { open, run, openTask, openExercise, close, complete, saveFailed };
}
