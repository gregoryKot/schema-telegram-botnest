// Сверка локального зеркала YSQ с сервером.
import { YSQ_PROGRESS_KEY, YSQ_RESULT_KEY } from './ysqStorageKeys';
import {
  markYsqProgressSynced,
  writeYsqProgress,
  clearYsqProgress,
  clearYsqResult,
  notifyYsqResultChanged,
} from './ysqProgressStore';

function isSynced(key: string): boolean {
  try {
    return (
      (
        JSON.parse(localStorage.getItem(key) ?? 'null') as {
          synced?: boolean;
        } | null
      )?.synced === true
    );
  } catch {
    return false;
  }
}

/**
 * Сверка с сервером (источник истины): запись, что уже была на сервере
 * (synced), а там её нет, — удалена на другом устройстве, стираем и не
 * заливаем обратно. Запись без отметки — ещё не залита, остаётся.
 * Звать только после УСПЕШНОГО ответа сервера.
 */
export function reconcileYsqMirror(
  progress: { answers?: unknown } | null | undefined,
  result: { answers?: unknown } | null | undefined,
): void {
  const server = {
    hasProgress: !!progress?.answers,
    hasResult: !!result?.answers,
  };
  if (!server.hasProgress && isSynced(YSQ_PROGRESS_KEY)) clearYsqProgress();
  if (!server.hasResult && isSynced(YSQ_RESULT_KEY)) {
    clearYsqResult();
    notifyYsqResultChanged();
  }
}

/** Загрузка приложения: сверка + незаконченный тест с сервера на это устройство. */
export function mirrorServerYsq(
  prog: { answers?: number[]; page: number } | null | undefined,
  result: { answers?: unknown } | null | undefined,
): void {
  reconcileYsqMirror(prog, result);
  if (prog?.answers && !result?.answers)
    writeYsqProgress(prog.answers, prog.page, true);
}

/** Фоновая заливка прогресса: локальная копия уже записана; принял сервер — копия «залита». */
export function pushYsqProgress(
  api: {
    saveYsqProgress: (answers: number[], page: number) => Promise<unknown>;
  },
  answers: number[],
  page: number,
): void {
  api
    .saveYsqProgress(answers, page)
    .then(markYsqProgressSynced)
    .catch((e) => console.error('saveYsqProgress failed', e));
}
