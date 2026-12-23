import { useCallback } from 'react';
import { api, type UserId } from '../../../api';
import { useAsyncData } from '../../../hooks/useAsyncData';
import { summarizePlanWork, type PlanWorkSummary } from '../../../../../shared/src/therapy/plan/planWork';

/** Сколько раз и когда работали над пунктами: один запрос на вкладку; сбой — строк просто нет. */
export function usePlanWork(clientId: UserId): Map<number, PlanWorkSummary> {
  const fetcher = useCallback(async () => summarizePlanWork((await api.getPlanWork(clientId)).entries), [clientId]);
  return useAsyncData(fetcher, new Map<number, PlanWorkSummary>(), clientId).data;
}
