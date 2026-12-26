import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { api, type UserTask } from '../../api';
import { taskRoute } from '../../../../shared/src/tasks/taskRoute';
import { useTasksChanged } from '../../../../shared/src/tasks/tasksChanged';
import { asArray } from '../../sections/today/safeData';
import { useTaskRun } from './taskRun';
import { streakStatus, type StreakStatus } from './streakStatus';
import '../../styles/task-run.css';

// Засчиталось ли задание — только по ответу сервера: пока его нет, строки нет.
export function TaskOutcomeLine() {
  const run = useTaskRun();
  if (!run) return null;
  const { kind } = taskRoute(run.task);
  // Серии и тест закрывает сам сервер — их состояние перечитывается.
  if (kind === 'diary' || kind === 'tracker') return <ServerLine task={run.task} finished="Серия закончена" />;
  if (kind === 'ysq') return <ServerLine task={run.task} finished="Задание засчитано" />;
  if (run.result === 'ok') return <Line>Задание засчитано</Line>;
  if (run.result === 'failed') return <Line retry={run.retry}>Не получилось отметить задание.</Line>;
  return null;
}

function ServerLine({ task, finished }: { task: UserTask; finished: string }) {
  const [status, setStatus] = useState<StreakStatus | 'failed' | null>(null);
  const latest = useRef(0);
  const load = useCallback(async () => {
    const seq = ++latest.current;
    let next: StreakStatus | 'failed' | null;
    try {
      const open = asArray<UserTask>(await api.getTasks());
      const history = open.some(t => t.id === task.id) ? [] : asArray<UserTask>(await api.getTaskHistory());
      next = streakStatus(task.id, open, history);
    } catch (e) {
      console.error('task status load failed', e);
      next = 'failed';
    }
    if (seq === latest.current) setStatus(next);
  }, [task.id]);
  useEffect(() => { void load(); }, [load]);
  useTasksChanged(() => void load());

  if (status === null) return null;
  if (status === 'failed') return <Line retry={() => void load()}>Не получилось проверить, засчиталось ли задание.</Line>;
  return <Line>{status.kind === 'finished' ? finished : status.text}</Line>;
}

function Line({ children, retry }: { children: ReactNode; retry?: () => void }) {
  return (
    <div className="task-line" role="status">
      <span>{children}</span>
      {retry && <button type="button" className="ds-link task-line-retry" onClick={retry}>Повторить</button>}
    </div>
  );
}
