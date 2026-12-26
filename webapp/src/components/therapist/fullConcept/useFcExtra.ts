// План и «что делали на сессиях» — только источник предложений глав 7–8: без них экран работает.
import { useEffect, useState } from 'react';
import { api, reportClientError, type UserId } from '../../../api';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import type { SessionWorkEntry } from '../../../../../shared/src/therapy/sessionWork/types';

export interface FcExtra {
  plan: PlanItem[];
  work: SessionWorkEntry[];
}

const report = (error: unknown) =>
  reportClientError({ message: 'full concept sources load failed', section: 'therapist.fullConcept', error });

export function useFcExtra(clientId: UserId | undefined): FcExtra {
  const [plan, setPlan] = useState<PlanItem[]>([]);
  const [work, setWork] = useState<SessionWorkEntry[]>([]);
  useEffect(() => {
    if (clientId === undefined) return;
    let alive = true;
    Promise.resolve().then(() => api.getTherapyPlan(clientId))
      .then((items) => { if (alive) setPlan(items); }).catch(report);
    Promise.resolve().then(() => api.getSessionWork(clientId))
      .then((res) => { if (alive) setWork(res.entries); }).catch(report);
    return () => { alive = false; };
  }, [clientId]);
  return { plan, work };
}
