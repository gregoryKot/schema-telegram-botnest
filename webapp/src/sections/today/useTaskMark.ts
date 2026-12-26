import { useCallback, useRef, useState } from 'react';
import type { UserTask } from '../../api';
import type { TaskRun } from '../../components/taskRun/taskRun';
import { completesOnSave, taskRoute } from '../../../../shared/src/tasks/taskRoute';

/** Один запуск задания: сохранение после закрытия экрана всё ещё его отмечает. */
export interface Launch { task: UserTask }

// Отметка обычного задания при сохранении: ждём ответа, принято или нет.
export function useTaskMark(launch: Launch | null, onTaskDone: (taskId: number) => Promise<boolean>) {
  const [mark, setMark] = useState<(Pick<TaskRun, 'result' | 'retry'> & { launch: Launch }) | null>(null);
  const claimed = useRef(new WeakSet<Launch>());

  const complete = useCallback(() => {
    if (!launch || !completesOnSave(taskRoute(launch.task)) || claimed.current.has(launch)) return;
    const send = () => {
      claimed.current.add(launch);
      setMark({ launch, result: 'pending' });
      void onTaskDone(launch.task.id).then(ok => {
        if (ok) { setMark({ launch, result: 'ok' }); return; }
        claimed.current.delete(launch);
        setMark({ launch, result: 'failed', retry: send });
      });
    };
    send();
  }, [launch, onTaskDone]);

  /** Само сохранение не дошло (карточка «Мне плохо») — задание не отмечаем; уже отмеченное первой карточкой не трогаем. */
  const saveFailed = useCallback((retry: () => void) => {
    if (!launch || claimed.current.has(launch)) return;
    setMark({ launch, result: 'failed', retry: () => { setMark({ launch, result: 'pending' }); retry(); } });
  }, [launch]);

  const run: TaskRun | null = launch && {
    task: launch.task,
    ...(mark?.launch === launch ? { result: mark.result, retry: mark.retry } : { result: 'idle' as const }),
  };

  return { run, complete, saveFailed };
}
