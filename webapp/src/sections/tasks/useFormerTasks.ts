import { useCallback, useMemo } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';
import { notifyTasksChanged, useTasksChanged } from '../../../../shared/src/tasks/tasksChanged';

// Какие задания клиент вправе стереть (от терапевта с закончившейся связью, К5 #1973) и само стирание.
// Список заданий перечитывается тем же событием, что после закрытия задания сервером.
// Кнопок в списке много, хук зовёт каждая: запрос один на всех, пока не вернулся ответ.
let inflight: Promise<number[]> | null = null;

export function useFormerTasks() {
  const fetcher = useCallback(() => (inflight ??= Promise.resolve().then(() => api.getRemovableTaskIds()).finally(() => { inflight = null; }))
    .catch((e: unknown) => { reportClientError({ message: 'former tasks load failed', section: 'tasks.former', error: e }); throw e; }), []);
  const { data, reload, failed } = useAsyncData<number[] | null>(fetcher, null);
  const ids: ReadonlySet<number> = useMemo(() => new Set(Array.isArray(data) ? data : []), [data]);
  useTasksChanged(() => void reload());
  const remove = useCallback(
    (id: number) => api.removeFormerTherapistTask(id).then(notifyTasksChanged),
    [],
  );
  // ready — ответ пришёл (или отказ): до него о бывших заданиях ничего не известно.
  return { ids, ready: data !== null || failed, remove };
}
