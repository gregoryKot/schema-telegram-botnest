import { useCallback, useEffect, useState } from 'react';
import { api, reportClientError } from '../../api';
import { notifyTasksChanged, useTasksChanged } from '../../../../shared/src/tasks/tasksChanged';

// Какие задания клиент вправе стереть (от терапевта с закончившейся связью, К5 #1973) и само стирание.
// Список заданий перечитывается тем же событием, что после закрытия задания сервером.
// Кнопок в списке много, хук зовёт каждая: запрос один на всех, пока не вернулся ответ.
let inflight: Promise<number[]> | null = null;

export function useFormerTasks() {
  const [ids, setIds] = useState<ReadonlySet<number>>(new Set());
  const load = useCallback(
    () => (inflight ??= Promise.resolve().then(() => api.getRemovableTaskIds()).finally(() => { inflight = null; }))
      .then(list => setIds(new Set(Array.isArray(list) ? list : [])))
      .catch((e: unknown) => reportClientError({ message: 'former tasks load failed', section: 'tasks.former', error: e })),
    [],
  );
  useEffect(() => { void load(); }, [load]);
  useTasksChanged(() => void load());
  const remove = useCallback(
    (id: number) => api.removeFormerTherapistTask(id).then(notifyTasksChanged),
    [],
  );
  return { ids, remove };
}
