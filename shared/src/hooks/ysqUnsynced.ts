// Ответы и итог теста, данные без связи, лежат только на устройстве. При старте
// приложения и при открытии теста серверная копия их не затирает, а они досылаются.
import { readLocalJson } from '../utils/localJson';
import {
  markYsqProgressSynced,
  writeYsqProgress,
  writeYsqResult,
} from './ysqProgressStore';
import { isSavedAnswers, type SavedAnswers } from './ysqSavedAnswers';
import { YSQ_PROGRESS_KEY, YSQ_RESULT_KEY } from './ysqStorageKeys';
import { submitYsqResult } from './ysqSubmitResult';
import type { YsqApi } from './ysqTest.types';

export interface YsqDraft {
  answers: number[];
  page: number;
}
/** Ответ сервера: форма не проверена. */
export type ServerCopy =
  { answers?: unknown; page?: number; completedAt?: string } | null | undefined;
export interface ServerYsq {
  progress: ServerCopy;
  result: ServerCopy;
}
export type YsqSendApi = Pick<
  YsqApi,
  'saveYsqProgress' | 'saveYsqResult' | 'deleteYsqProgress'
>;

const sameAnswers = (a: unknown, b: unknown) =>
  JSON.stringify(a) === JSON.stringify(b);

/** Черновик прохождения на этом устройстве. */
export function readYsqDraft(): YsqDraft | null {
  const saved = readLocalJson(YSQ_PROGRESS_KEY, isSavedAnswers, null);
  return saved && { answers: saved.answers, page: saved.page ?? 0 };
}

/** Свой ответ важнее серверного; вопросы без своего ответа берутся с сервера
 *  (отвечены на другом устройстве). Тест начат заново — старое не подмешивается. */
export function mergeYsqDraft(
  local: SavedAnswers,
  server: ServerCopy,
): YsqDraft {
  const page = local.page ?? 0;
  if (local.fresh || !isSavedAnswers(server))
    return { answers: local.answers, page };
  const answers = local.answers.map((a, i) => a || server.answers[i]);
  return sameAnswers(answers, local.answers)
    ? { answers, page }
    : { answers, page: Math.max(page, server.page ?? 0) };
}

/** Фоновая заливка прогресса: локальная копия уже записана; принял сервер — копия «залита». */
export function pushYsqProgress(
  api: Pick<YsqApi, 'saveYsqProgress'>,
  answers: number[],
  page: number,
): void {
  api
    .saveYsqProgress(answers, page)
    .then(() => markYsqProgressSynced(answers))
    .catch((e) => console.error('saveYsqProgress failed', e));
}

/** Прогресс на сервере только что удалён, а новый заход мог уже начаться. */
function pushDraftAgain(api: YsqSendApi): void {
  const next = readYsqDraft();
  if (next) pushYsqProgress(api, next.answers, next.page);
}

function sendDraft(api: YsqSendApi, server: ServerCopy): YsqDraft | null {
  const local = readLocalJson(YSQ_PROGRESS_KEY, isSavedAnswers, null);
  if (!local || local.synced) return null;
  const draft = mergeYsqDraft(local, server);
  // Запись старой версии при пустом сервере не досылается: могла быть залита
  // раньше, а потом удалена на другом устройстве.
  if (server?.answers || local.synced === false) {
    writeYsqProgress(draft.answers, draft.page);
    pushYsqProgress(api, draft.answers, draft.page);
  }
  return draft;
}

type ResultFate = 'send' | 'accepted' | 'outdated';

/** accepted — сервер итог принял, а ответ до устройства не дошёл; outdated — на
 *  другом устройстве тест пройден позже. */
function resultFate(local: SavedAnswers, server: ServerCopy): ResultFate {
  if (!isSavedAnswers(server)) return 'send';
  if (sameAnswers(server.answers, local.answers)) return 'accepted';
  const serverAt = Date.parse(server.completedAt ?? '') || 0;
  return serverAt < Date.parse(local.date ?? '') ? 'send' : 'outdated';
}

/** Прогресс на сервере — остаток того же прохождения, что и сданный итог. */
const isLeftover = (progress: ServerCopy, result: SavedAnswers) =>
  isSavedAnswers(progress) &&
  progress.answers.every((a, i) => !a || a === result.answers[i]);

/** Досылает незалитое. draft и result — показывать вместо серверных копий;
 *  progress — серверный прогресс, если он ещё нужен. */
export function sendUnsyncedYsq(
  api: YsqSendApi,
  server: ServerYsq,
  setSaveError: (failed: boolean) => void = () => undefined,
): {
  draft: YsqDraft | null;
  result: SavedAnswers | null;
  progress: ServerCopy;
} {
  const local = readLocalJson(YSQ_RESULT_KEY, isSavedAnswers, null);
  if (local?.date && !local.synced) {
    const fate = resultFate(local, server.result);
    // Старая версия без отметки при пустом сервере — как в sendDraft.
    if (fate === 'send' && (server.result?.answers || local.synced === false)) {
      void submitYsqResult(api, local.answers, setSaveError).then((sent) => {
        if (sent) pushDraftAgain(api);
      });
      return { draft: readYsqDraft(), result: local, progress: null };
    }
    if (fate !== 'send' && isSavedAnswers(server.result))
      writeYsqResult(
        server.result.completedAt ?? local.date,
        server.result.answers,
        true,
      );
    if (fate === 'accepted' && isLeftover(server.progress, local)) {
      void api
        .deleteYsqProgress()
        .then(() => pushDraftAgain(api))
        .catch((e) => console.error('deleteYsqProgress failed', e));
      return { draft: readYsqDraft(), result: null, progress: null };
    }
  }
  const { progress } = server;
  return { draft: sendDraft(api, progress), result: null, progress };
}
