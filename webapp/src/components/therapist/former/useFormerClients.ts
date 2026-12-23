import { useCallback } from 'react';
import { api } from '../../../api';
import { useAsyncData } from '../../../hooks/useAsyncData';
import type { FormerClient } from '../../../../../shared/src/apiTypes';

export type FormerList = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; clients: FormerClient[] };

/** Бывшие клиенты терапевта: loading → ready | failed; retry перезагружает. */
export function useFormerClients(): { list: FormerList; retry: () => void } {
  const fetcher = useCallback(async () => (await api.listFormerClients()).clients, []);
  const { data, failed, retry } = useAsyncData<FormerClient[] | null>(fetcher, null);
  const list: FormerList = failed ? { state: 'failed' } : data ? { state: 'ready', clients: data } : { state: 'loading' };
  return { list, retry: () => void retry() };
}
