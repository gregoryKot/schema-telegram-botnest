// Сверка локального зеркала YSQ с сервером.
import { isRecord, parseJsonAs, readLocalJson } from '../utils/localJson';
import { readLocal } from '../utils/safeLocalStorage';
import { YSQ_PROGRESS_KEY, YSQ_RESULT_KEY } from './ysqStorageKeys';
import {
  writeYsqProgress,
  writeYsqResult,
  clearYsqProgress,
  clearYsqResult,
  notifyYsqResultChanged,
} from './ysqProgressStore';
import { isSavedAnswers } from './ysqSavedAnswers';
import type { YsqApi } from './ysqTest.types';
import {
  sendUnsyncedYsq,
  type ServerCopy,
  type ServerYsq,
  type YsqDraft,
  type YsqSendApi,
} from './ysqUnsynced';

type YsqLoadApi = Pick<YsqApi, 'getYsqProgress' | 'getYsqResult'>;

const isSynced = (raw: string | null) =>
  parseJsonAs(raw, isRecord, null)?.synced === true;

/**
 * Сверка с сервером (источник истины): запись, что уже была на сервере
 * (synced), а там её нет, — удалена на другом устройстве, стираем и не
 * заливаем обратно. Запись без отметки — ещё не залита, остаётся.
 * Звать только после УСПЕШНОГО ответа сервера.
 */
export function reconcileYsqMirror(
  progress: ServerCopy,
  result: ServerCopy,
): void {
  if (!progress?.answers && isSynced(readLocal(YSQ_PROGRESS_KEY)))
    clearYsqProgress();
  if (!result?.answers && isSynced(readLocal(YSQ_RESULT_KEY))) {
    clearYsqResult();
    notifyYsqResultChanged();
  }
}

/** Пока шёл запрос, запись на устройстве сменилась и уже залита (или стёрта) —
 *  ответ сервера старше неё. */
function newest(key: string, before: string | null, server: ServerCopy) {
  const now = readLocal(key);
  if (now === before || (now !== null && !isSynced(now))) return server;
  const local = parseJsonAs(now, isSavedAnswers, null);
  return local && { ...local, completedAt: local.date };
}

/** Копии теста с сервера, не старше того, что уже лежит на устройстве. */
export async function loadServerYsq(api: YsqLoadApi): Promise<ServerYsq> {
  const progressBefore = readLocal(YSQ_PROGRESS_KEY);
  const resultBefore = readLocal(YSQ_RESULT_KEY);
  const [progress, result] = await Promise.all([
    api.getYsqProgress(),
    api.getYsqResult(),
  ]);
  return {
    progress: newest(YSQ_PROGRESS_KEY, progressBefore, progress),
    result: newest(YSQ_RESULT_KEY, resultBefore, result),
  };
}

/** Загрузка приложения: сверка, досылка незалитого и незаконченный тест с
 *  сервера на это устройство. */
export async function mirrorServerYsq(
  api: YsqLoadApi & YsqSendApi,
): Promise<void> {
  const server = await loadServerYsq(api);
  reconcileYsqMirror(server.progress, server.result);
  const { draft, result, progress } = sendUnsyncedYsq(api, server);
  if (draft || result || server.result?.answers || !progress?.answers) return;
  writeYsqProgress(progress.answers as number[], progress.page ?? 0, true);
}

/** Открытие теста: то же, но возвращает, что показать. */
export function resumeYsq(
  api: YsqSendApi,
  server: ServerYsq,
  setSaveError: (failed: boolean) => void,
): {
  progress: YsqDraft | null;
  result: { answers: number[]; date?: string } | null;
} {
  reconcileYsqMirror(server.progress, server.result);
  const own = sendUnsyncedYsq(api, server, setSaveError);
  let progress = own.draft;
  if (!progress && isSavedAnswers(own.progress)) {
    progress = { answers: own.progress.answers, page: own.progress.page ?? 0 };
    writeYsqProgress(progress.answers, progress.page, true);
  }
  // На сервере итога нет, а на устройстве есть — показываем его, не черновик.
  if (own.result || !isSavedAnswers(server.result))
    return {
      progress,
      result: readLocalJson(YSQ_RESULT_KEY, isSavedAnswers, null),
    };
  const date = server.result.completedAt ?? new Date().toISOString();
  writeYsqResult(date, server.result.answers, true);
  return { progress, result: { answers: server.result.answers, date } };
}
