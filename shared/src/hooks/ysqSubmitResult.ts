// Отправка итога теста на схемы: сразу после теста, повтор после сбоя и досылка
// при старте (ysqUnsynced) — одна функция.
import { notifyTasksChanged } from '../tasks/tasksChanged';
import {
  markYsqResultSynced,
  notifyYsqResultChanged,
} from './ysqProgressStore';
import type { YsqApi } from './ysqTest.types';

type SubmitApi = Pick<YsqApi, 'saveYsqResult' | 'deleteYsqProgress'>;
interface Sending {
  key: string;
  saved: Promise<void>;
  /** Итог принят и прогресс на сервере удалён; false — итог не принят. */
  done: Promise<boolean>;
}

let sending: Sending | null = null;

/** Старт приложения и открытый тест могут слать один итог разом: второй вызов
 *  ждёт первый, иначе в истории две одинаковые попытки. */
function send(api: SubmitApi, answers: number[]): Sending {
  const key = JSON.stringify(answers);
  if (sending?.key === key) return sending;
  const saved = api.saveYsqResult(answers).then(() => {
    markYsqResultSynced(answers);
    notifyTasksChanged();
  });
  const done = saved.then(
    () =>
      api
        .deleteYsqProgress()
        .catch((e) => console.error('deleteYsqProgress failed', e))
        .finally(notifyYsqResultChanged)
        .then(() => true),
    () => false,
  );
  const current = { key, saved, done };
  sending = current;
  void done.then(() => {
    if (sending === current) sending = null;
  });
  return current;
}

export function submitYsqResult(
  api: SubmitApi,
  answers: number[],
  setSaveError: (failed: boolean) => void,
  onSaved?: () => unknown,
): Promise<boolean> {
  const { saved, done } = send(api, answers);
  saved
    .then(() => {
      setSaveError(false);
      onSaved?.();
    })
    .catch(() => setSaveError(true));
  return done;
}
