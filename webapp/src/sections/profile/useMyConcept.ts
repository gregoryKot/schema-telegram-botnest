import { useCallback, useEffect } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, ApiError, reportClientError } from '../../api';
import type { ClientSharedConcept } from '../../../../shared/src/therapy/clientConceptualization';
import { CLIENT_CONCEPT_OPENED_EVENT } from '../../../../shared/src/share/analytics';
export type MyConceptState =
  | { status: 'loading' }
  | { status: 'ready'; concept: ClientSharedConcept }
  /** 404: терапевт выключил показ (или связь закончилась), пока строка ещё висела. */
  | { status: 'hidden' }
  | { status: 'error' };

/**
 * Схема случая клиента для листа «Схема случая» (GET /api/therapy/my-concept,
 * мимо кеша — показ выключает терапевт). Открытие — событие
 * client_concept_opened, отказ
 * сети — отчёт наверх: экран-тупик без отчёта молчал бы (правило №14).
 */
export function useMyConcept(): MyConceptState {
  const fetcher = useCallback((): Promise<MyConceptState> => api.getMyConcept().then(
    (concept) => ({ status: 'ready', concept }),
    (e: unknown) => {
      if (e instanceof ApiError && e.status === 404) return { status: 'hidden' };
      reportClientError({ message: 'my concept load failed', section: 'profile.myConcept', error: e });
      return { status: 'error' };
    },
  ), []);
  const { data: state } = useAsyncData<MyConceptState>(fetcher, { status: 'loading' });
  useEffect(() => {
    if (state.status === 'ready') api.trackEvent(CLIENT_CONCEPT_OPENED_EVENT);
  }, [state.status]);
  return state;
}
