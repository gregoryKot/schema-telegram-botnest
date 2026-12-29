import { useCallback, useEffect, useState } from 'react';
import { api, reportClientError, type UserTask } from '../../api';
import { asArray } from './safeData';
import { useTasksChanged } from '../../../../shared/src/tasks/tasksChanged';

// Загрузка и мутации заданий. Фоновая загрузка экран не роняет: сбой уходит в reportClientError.
// Действие самого человека (completeTask/afterCreate) обязано сказать о сбое — taskError.
export function useTaskActions(refreshKey: number | undefined, section = 'today.tasks') {
  const [tasks, setTasks] = useState<UserTask[]>([]);
  const [taskHistory, setTaskHistory] = useState<UserTask[]>([]);
  const [taskError, setTaskError] = useState(false);
  // Первая загрузка закончилась (удачно или нет): узел заданий по ссылке
  // (`tasks_<id>`) решает, открыть задание или показать список.
  const [loaded, setLoaded] = useState(false);
  // Список ни разу не пришёл: «заданий нет» говорить нельзя. Показанный список сбой повтора не отменяет.
  const [fetched, setFetched] = useState(false);

  const load = useCallback(
    () => Promise.all([api.getTasks(), api.getTaskHistory()]).then(([t, h]) => {
      setTasks(asArray(t));
      setTaskHistory(asArray(h));
      setFetched(true);
    }),
    [],
  );

  const reload = useCallback(
    () => load()
      .catch((e: unknown) => reportClientError({ message: 'tasks background load failed', section, error: e }))
      .finally(() => setLoaded(true)),
    [load, section],
  );
  useEffect(() => { void reload(); }, [refreshKey, reload]);
  // Задание закрыл сервер (пройденный тест на схемы): список перечитывается,
  // а не ждёт перезагрузки (QA 2026-11, К1).
  useTasksChanged(() => void reload());

  const completeTask = useCallback(
    (id: number, onDone?: () => void) => {
      setTaskError(false);
      // Ответ — принял ли сервер отметку: сбой перечитывания списка её не отменяет.
      return api.completeTask(id, true).then(
        () => load().then(() => onDone?.()).catch(() => setTaskError(true)).then(() => true),
        () => { setTaskError(true); return false; },
      );
    },
    [load],
  );

  const afterCreate = useCallback(
    (onDone?: () => void) => {
      setTaskError(false);
      return load().then(() => onDone?.()).catch(() => setTaskError(true));
    },
    [load],
  );

  return { tasks, taskHistory, taskError, loaded, loadFailed: loaded && !fetched, reload, completeTask, afterCreate };
}
