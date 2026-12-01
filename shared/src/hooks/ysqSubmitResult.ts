// Отправка итога теста на схемы (useYsqTest): первая попытка и повтор после
// сбоя — одна функция. Вынесено из хука, чтобы он не рос (правило №10).
import { notifyTasksChanged } from '../tasks/tasksChanged';
import {
  markYsqResultSynced,
  notifyYsqResultChanged,
} from './ysqProgressStore';
import type { YsqApi } from './ysqTest.types';

export function submitYsqResult(
  api: Pick<YsqApi, 'saveYsqResult' | 'deleteYsqProgress'>,
  answers: number[],
  setSaveError: (failed: boolean) => void,
  onSaved?: () => unknown,
): void {
  api
    .saveYsqResult(answers)
    .then(() => {
      setSaveError(false);
      markYsqResultSynced();
      notifyTasksChanged();
      onSaved?.();
      void api
        .deleteYsqProgress()
        .catch((e) => console.error('deleteYsqProgress failed', e))
        .finally(notifyYsqResultChanged);
    })
    .catch(() => setSaveError(true));
}
