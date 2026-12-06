import { useEffect, useState } from 'react';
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
  const [state, setState] = useState<MyPathState>({ status: 'loading' });
  useEffect(() => {
    let alive = true;
    api.getMyTherapyPath().then(
      (path) => {
        if (!alive) return;
        setState({ status: 'ready', path });
        trackPathClientOpened(api);
      },
      (e: unknown) => {
        if (!alive) return;
        if (e instanceof ApiError && e.status === 404) return setState({ status: 'hidden' });
        setState({ status: 'error' });
        reportClientError({ message: 'my path load failed', section: 'profile.myPath', error: e });
      },
    );
    return () => { alive = false; };
  }, []);
  return state;
}
