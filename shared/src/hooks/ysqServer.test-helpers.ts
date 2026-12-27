// Поддельный сервер теста YSQ с памятью: online=false — запросы падают, как без связи.
import type { YsqApi } from './ysqTest.types';

type Progress = { answers: number[]; page: number } | null;
type Result = { answers: number[]; completedAt: string } | null;

export function makeYsqServer(
  init: { progress?: Progress; result?: Result } = {},
) {
  const state = {
    online: true,
    progress: init.progress ?? null,
    result: init.result ?? null,
    /** Сколько попыток легло в историю. */
    attempts: 0,
  };
  const call = <T>(run: () => T): Promise<T> =>
    state.online
      ? Promise.resolve().then(run)
      : Promise.reject(new Error('нет связи'));
  const api: YsqApi = {
    getYsqHistory: () => call(() => null),
    getYsqResult: () => call(() => state.result),
    getYsqProgress: () => call(() => state.progress),
    saveYsqProgress: (answers, page) =>
      call(() => {
        state.progress = { answers, page };
      }),
    saveYsqResult: (answers) =>
      call(() => {
        state.result = { answers, completedAt: new Date().toISOString() };
        state.attempts += 1;
      }),
    deleteYsqProgress: () =>
      call(() => {
        state.progress = null;
      }),
  };
  return { api, state };
}
