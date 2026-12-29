import { useCallback, useEffect, useRef, useState } from 'react';
import { useAsyncData } from '../../../../hooks/useAsyncData';
import { api, reportClientError, type UserId } from '../../../../api';
import type { PathPhasePatch, PathResponse } from '../../../../../../shared/src/therapy/path/pathApi';
import type { PathPhaseDraft, TherapyPath } from '../../../../../../shared/src/therapy/path/pathModel';
import type { PathStartOptions } from '../../../../../../shared/src/therapy/path/pathCreateBody';
import { editGate } from '../editGate';
import { movePhaseIds } from './pathView';
import { withPathEvents } from './pathEvents';

/**
 * Путь открытого клиента (#1522): загрузка и правки. `path === undefined` — ещё грузится, `null` — пути нет,
 * `failed` — не пришёл (сбой ≠ «пути нет»). Правка по одной, как в usePlanItems: пока запрос в пути (`busy`),
 * второй не уходит; отказ — строкой в `error`. Каждая ручка отвечает путём целиком — он и заменяет текущий.
 */
function usePathCore(clientId: UserId, seed?: TherapyPath | null) {
  const [gate] = useState(editGate);
  const fetcher = useCallback(async () => {
    try {
      return (await gate.read(() => api.getTherapyPath(clientId))).path;
    } catch (e) {
      reportClientError({ message: 'therapy path load failed', section: 'therapist.path', error: e });
      throw e;
    }
  }, [clientId, gate]);
  const { data: path, failed, retry, setData: setPath } = useAsyncData<TherapyPath | null | undefined>(fetcher, seed, clientId);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const inFlight = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);

  async function run(failText: string, work: () => Promise<PathResponse>): Promise<boolean> {
    if (inFlight.current) return false;
    inFlight.current = true;
    setBusy(true);
    setError('');
    try {
      await gate.edit(async () => {
        const res = await work();
        if (alive.current) setPath(res.path);
      });
      return true;
    } catch (e) {
      reportClientError({ message: 'therapy path change failed', section: 'therapist.path', error: e });
      if (alive.current) setError(failText);
      return false;
    } finally {
      inFlight.current = false;
      if (alive.current) setBusy(false);
    }
  }

  const patchPhase = (id: number, body: PathPhasePatch, failText = 'Не удалось сохранить фазу') =>
    run(failText, () => api.updatePathPhase(id, body));

  return {
    path, failed, busy, error, reload: () => void retry(),
    clearError: () => setError(''),
    create: (startDate: string, templateId: string | null, phases: PathPhaseDraft[], ownTemplateId?: number, start?: PathStartOptions) =>
      run('Не удалось собрать путь', () => api.createTherapyPath(clientId, ownTemplateId != null ? { startDate, ownTemplateId, ...start } : { startDate, templateId, phases, ...start })),
    patchPhase,
    setShown: (shown: boolean) => run(shown ? 'Не удалось показать путь клиенту' : 'Не удалось скрыть путь', () => api.setTherapyPathShown(clientId, shown)),
    setStartDate: (startDate: string) => run('Не удалось изменить старт', () => api.setTherapyPathStart(clientId, startDate)),
    /** «Сдвинуть сроки»: у текущей фазы больше недель — плановый конец не раньше сегодня. */
    shiftPhase: (id: number, weeks: number) => patchPhase(id, { weeks }, 'Не удалось сдвинуть сроки'),
    advance: (id: number, date: string) => run('Не удалось перейти к следующей фазе', () => api.advancePathPhase(id, date)),
    /** «Вернуть в работу»: отмена перехода. */
    reopen: (id: number) => run('Не удалось вернуть фазу', () => api.reopenPathPhase(id)),
    addPhase: (draft: PathPhaseDraft) => run('Не удалось добавить фазу', () => api.addPathPhase(clientId, draft)),
    removePath: () => run('Не удалось удалить путь', () => api.deleteTherapyPath(clientId).then(() => ({ path: null }))), // DELETE без тела: пути нет,
    removePhase: (id: number) => run('Не удалось удалить фазу', () => api.deletePathPhase(clientId, id)),
    /** Фаза меняется местами с соседом (dir: -1 — выше); сервер получает весь порядок. */
    movePhase: (id: number, dir: -1 | 1) => {
      const next = path ? movePhaseIds(path.phases, id, dir) : null;
      return next ? run('Не удалось переставить фазу', () => api.reorderPathPhases(clientId, next)) : Promise.resolve(false);
    },
  };
}
/** `seed` — путь, пришедший с карточкой: виден до ответа; правку поздний ответ не затирает (editGate). */
export const usePath = (clientId: UserId, seed?: TherapyPath | null) => withPathEvents(usePathCore(clientId, seed));
export type PathState = ReturnType<typeof usePath>;
