import { useCallback, useEffect, useState } from 'react';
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
  const [data, setData] = useState<FormerDataState>({ state: 'loading' });
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    Promise.all([
      api.getFormerNotes(clientId), api.getFormerConcept(clientId), api.getFormerModeMaps(clientId),
      api.getFormerPlan(clientId), api.getFormerPath(clientId),
    ]).then(
      ([notes, concept, maps, plan, path]) => { if (alive) setData({ state: 'ready', data: { notes, concept, maps, plan, path: path.path } }); },
      () => { if (alive) setData({ state: 'failed' }); },
    );
    return () => { alive = false; };
  }, [clientId, attempt]);
  const retry = useCallback(() => { setData({ state: 'loading' }); setAttempt((n) => n + 1); }, []);
  return { data, retry };
}
