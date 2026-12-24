import { useCallback, useEffect } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, ApiError, reportClientError } from '../../api';
import type { ClientPathView } from '../../../../shared/src/therapy/path/pathModel';
import { trackPathClientOpened } from '../../../../shared/src/share/pathAnalytics';

export type MyPathState =
  | { status: 'loading' }
  | { status: 'ready'; path: ClientPathView }
  /** 404: терапевт выключил показ (или связь закончилась), пока строка ещё висела. */
  | { status: 'hidden' }
  | { status: 'error' };

/**
 * Путь терапии клиента для листа «Путь терапии» (GET /api/therapy/my-path, мимо кеша — показ выключает
 * терапевт). Открытие — событие therapy_path_client_opened; отказ сети — отчёт наверх (правило №14).
 */
export function useMyPath(): MyPathState {
  const fetcher = useCallback((): Promise<MyPathState> => api.getMyTherapyPath().then(
    (path) => ({ status: 'ready', path }),
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 404) return { status: 'hidden' };
      reportClientError({ message: 'my path load failed', section: 'profile.myPath', error: e });
      return { status: 'error' };
    },
  ), []);
  const { data: state } = useAsyncData<MyPathState>(fetcher, { status: 'loading' });
  useEffect(() => {
    if (state.status === 'ready') trackPathClientOpened(api);
  }, [state.status]);
  return state;
}

// Подписи листа: что пройдено, что идёт, неделя пути.
/** Ни одна фаза не идёт (между фазами или до старта) — статусов нет: клиенту не видно, что закончено. */
export function myPathStates(view: ClientPathView): (string | null)[] {
  return view.phases.map((_, i) => {
    if (view.current < 0) return null;
    if (i < view.current) return 'Пройден';
    return i === view.current ? 'Идёт сейчас' : 'Впереди';
  });
}

/** «Неделя 5 из 28»; срок неизвестен или вышел — «Неделя 30»; до старта — null. */
export function myPathWeek(view: ClientPathView): string | null {
  if (view.week == null) return null;
  return view.weeks != null && view.week <= view.weeks ? `Неделя ${view.week} из ${view.weeks}` : `Неделя ${view.week}`;
}
