import { useCallback } from 'react';
import { api, type TherapyRelationInfo } from '../../api';
import { idle, useReportedData } from '../../hooks/useAsyncData';
import { ownTherapistRelation } from '../../../../shared/src/therapy/ownTherapist';
import { cacheClientRelation, getTherapistContact, hasConnectedTherapist } from '../../../../shared/src/utils/therapistContact';

/**
 * Связь с терапевтом для экранов с мостом. `unknown` — сервер не ответил и на устройстве о терапевте
 * ничего не записано: показывать «терапевта нет» нельзя, вместо моста — плашка с повтором.
 */
export function useTherapistLink(refreshKey: number | undefined, enabled = true) {
  const fetcher = useCallback(() => {
    if (!enabled) return idle<TherapyRelationInfo | null>();
    return api.getTherapyRelation().then(r => {
      // Контакт специалиста пишет загрузка профиля: своя терапия (role 'client' без клиентов) его не затирает.
      if (r?.role !== 'therapist' && !getTherapistContact().isTherapist) cacheClientRelation(ownTherapistRelation(r));
      return r;
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps -- refreshKey: перечитать после изменения
  }, [refreshKey, enabled]);
  const { data, failed, reload } = useReportedData<TherapyRelationInfo | null | undefined>('therapist link', fetcher, undefined);
  const loadFailed = failed && data === undefined;
  return { relation: data, loadFailed, unknown: loadFailed && !hasConnectedTherapist(), reload };
}
