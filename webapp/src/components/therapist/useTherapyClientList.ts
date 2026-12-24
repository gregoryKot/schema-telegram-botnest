import { useCallback } from 'react';
import { api, type TherapyClientSummary } from '../../api';
import { idle, useReportedData } from '../../hooks/useAsyncData';

/**
 * Клиенты терапевта для выбора из справочника («В план», «Про клиента»): undefined — грузится,
 * null — не пришёл. `skip` — клиент уже известен (справочник из карточки), список не нужен.
 */
export function useTherapyClientList(skip = false): TherapyClientSummary[] | null | undefined {
  const fetcher = useCallback(async (): Promise<TherapyClientSummary[]> => (skip ? idle() : api.getTherapyClients()), [skip]);
  const { data, failed } = useReportedData<TherapyClientSummary[] | undefined>('therapist.clients', fetcher, undefined);
  return failed ? null : data;
}
