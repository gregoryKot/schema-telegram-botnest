import { useCallback } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import { api, reportClientError } from '../../api';

/** Роль из профиля: у терапевта блок «Роль психолога» не нужен. null — загрузка; при сбое — false (секция остаётся). */
export function useIsTherapist(): boolean | null {
  const fetcher = useCallback(() => api.getProfile().then(
    (p) => p.role === 'THERAPIST',
    (e: unknown) => { reportClientError({ message: 'account role load failed', section: 'account', error: e }); return false; },
  ), []);
  return useAsyncData<boolean | null>(fetcher, null).data;
}
