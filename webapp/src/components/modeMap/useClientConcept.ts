import { useCallback } from 'react';
import { idle, useReportedData } from '../../hooks/useAsyncData';
import { api, type UserId } from '../../api';
import type { ClientConceptState } from './clientConceptContext';
import { toClientConcept } from './conceptSync';

/** Один запрос концептуализации на открытую карту; без clientId (личная карта клиента) не грузит. */
export function useClientConcept(clientId: UserId | null | undefined): ClientConceptState {
  const fetcher = useCallback(
    async (): Promise<ClientConceptState> => (clientId == null ? idle() : toClientConcept(await api.getConceptualization(clientId))),
    [clientId],
  );
  const { data, failed } = useReportedData<ClientConceptState>('modeMap.concept', fetcher, null, clientId);
  return failed ? 'failed' : data; // не пусто — иначе «схем нет» вместо «не загрузилось»
}
