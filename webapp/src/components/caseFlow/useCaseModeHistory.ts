import { useAsyncData } from '../../hooks/useAsyncData';
import { api } from '../../api';
import type { CaseHistoryEntry } from '../../../../shared/src/case/quick/caseRepeat';

const fetchHistory = (): Promise<CaseHistoryEntry[]> => api.getModeDiary()
  .then((list) => list.map((e) => ({ modeId: e.modeId, createdAt: e.createdAt })))
  .catch((e: unknown) => { console.error('case mode history load failed', e); throw e; });

/**
 * Записи режимов ДО этого разбора: грузятся один раз при открытии потока.
 * null — ещё грузится или сбой: тогда экран не говорит ни «впервые», ни «повтор».
 */
export function useCaseModeHistory(): CaseHistoryEntry[] | null {
  return useAsyncData<CaseHistoryEntry[] | null>(fetchHistory, null).data;
}
