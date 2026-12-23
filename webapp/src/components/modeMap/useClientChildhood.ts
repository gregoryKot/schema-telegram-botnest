import { useCallback } from 'react';
import { idle, useReportedData } from '../../hooks/useAsyncData';
import { api, type UserId } from '../../api';

export type ClientChildhood =
  | { status: 'idle' | 'loading' | 'error' }
  | { status: 'ready'; ratings: Record<string, number> };

/**
 * Оценки клиента из упражнения «Колесо детства» (0–10 по потребностям) для колеса на
 * холсте терапевта. Берутся из данных клиента для терапевта (client-data): клиент,
 * закрывший профиль от терапевта, отдаёт пусто — как и YSQ. Без клиента — idle.
 */
export function useClientChildhood(clientId: UserId | undefined) {
  const fetcher = useCallback(
    async (): Promise<Record<string, number>> => (clientId == null
      ? idle()
      : (await api.getTherapyClientData(clientId)).childhoodRatings ?? {}),
    [clientId],
  );
  const { data, failed, retry } = useReportedData<Record<string, number> | null>('modeMap.childhood', fetcher, null, clientId);
  const state: ClientChildhood = clientId == null ? { status: 'idle' }
    : failed ? { status: 'error' }
      : data ? { status: 'ready', ratings: data } : { status: 'loading' };
  return { state, retry: () => void retry() };
}
