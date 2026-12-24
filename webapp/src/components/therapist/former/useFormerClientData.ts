import { useCallback } from 'react';
import { useReportedData } from '../../../hooks/useAsyncData';
import { api } from '../../../api';
import type { UserId } from '../../../../../shared/src/userId';
import type { TherapistNotesPage } from '../../../../../shared/src/therapy/notesPage';
import type { ClientConceptualizationBase } from '../../../../../shared/src/therapy/clientConceptualization';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import type { TherapyPath } from '../../../../../shared/src/therapy/path/pathModel';

export interface FormerData {
  notes: TherapistNotesPage;
  concept: ClientConceptualizationBase | null;
  maps: { id: number; title: string }[];
  plan: PlanItem[];
  path: TherapyPath | null;
}

export type FormerDataState = { state: 'loading' } | { state: 'failed' } | { state: 'ready'; data: FormerData };

/** Все разделы записей одним заходом: любой сбой — «не загрузилось» целиком, не пустой раздел. */
export function useFormerClientData(clientId: UserId): { data: FormerDataState; retry: () => void } {
  const fetcher = useCallback(async (): Promise<FormerData> => {
    const [notes, concept, maps, plan, path] = await Promise.all([
      api.getFormerNotes(clientId), api.getFormerConcept(clientId), api.getFormerModeMaps(clientId),
      api.getFormerPlan(clientId), api.getFormerPath(clientId),
    ]);
    return { notes, concept, maps, plan, path: path.path };
  }, [clientId]);
  const { data, failed, retry } = useReportedData<FormerData | null>('therapist.formerClient', fetcher, null, clientId);
  const state: FormerDataState = failed ? { state: 'failed' } : data ? { state: 'ready', data } : { state: 'loading' };
  return { data: state, retry: () => void retry() };
}
