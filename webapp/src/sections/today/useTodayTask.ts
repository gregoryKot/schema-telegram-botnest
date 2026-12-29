import { useEffect, useState } from 'react';
import type { UserTask } from '../../api';
import { haptic } from '../../haptic';
import { taskRoute } from '../../../../shared/src/tasks/taskRoute';
import { useFormerTasks } from '../tasks/useFormerTasks';
import { useTaskActions } from './useTaskActions';
import { useTaskLauncher, type TaskLauncherDeps } from './useTaskLauncher';
import { otherTasksCount, pickTodayTask } from './todayTask';
import { trackHomeTile } from './trackHomeTile';

/** Сколько держится «Задание засчитано», прежде чем карточка сменится. */
export const MARKED_MS = 1800;

// Была ли карточка при прошлом показе экрана: тогда на загрузке — её силуэт, а не прыжок
// раскладки при каждом возврате на «Сегодня». Только в памяти вкладки.
let hadCard = false;

export function useTodayTask(refreshKey: number | undefined, deps: Omit<TaskLauncherDeps, 'onTaskDone'>) {
  const { tasks, loaded: listLoaded, loadFailed, completeTask, reload } = useTaskActions(refreshKey);
  const [mark, setMark] = useState<{ task: UserTask; done: boolean } | null>(null);
  const [failedId, setFailedId] = useState<number | null>(null);
  // Принятые сервером: сбой перечитывания списка не вернёт сделанное на карточку.
  const [closed, setClosed] = useState<ReadonlySet<number>>(new Set());
  const open = tasks.filter(t => !closed.has(t.id));
  const former = useFormerTasks();
  const loaded = listLoaded && former.ready;
  const picked = loaded ? pickTodayTask(open, former.ids) : null;
  const task = mark?.task ?? picked;
  const close = (id: number) => completeTask(id).then(ok => {
    if (ok) setClosed(prev => new Set(prev).add(id));
    return ok;
  });
  const launcher = useTaskLauncher({ ...deps, onTaskDone: close });

  useEffect(() => { if (loaded) hadCard = picked !== null; }, [loaded, picked]);
  useEffect(() => {
    if (!mark?.done) return;
    const timer = setTimeout(() => setMark(null), MARKED_MS);
    return () => clearTimeout(timer);
  }, [mark]);

  const start = (t: UserTask) => {
    haptic.tap();
    trackHomeTile('task');
    if (taskRoute(t).kind !== 'self') { launcher.openTask(t); return; }
    setFailedId(null);
    setMark({ task: t, done: false });
    void close(t.id).then(ok => {
      setFailedId(ok ? null : t.id);
      setMark(ok ? { task: t, done: true } : null);
    });
  };

  return {
    task,
    loaded,
    loadFailed,
    pending: !loaded && hadCard,
    more: task ? otherTasksCount(open, task.id) : 0,
    busy: mark !== null && !mark.done,
    done: mark?.done === true,
    failed: task !== null && failedId === task.id,
    start,
    launcher,
    reload,
  };
}
