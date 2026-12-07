import { useEffect, useRef, useState } from 'react';
import { api, reportClientError } from '../../../api';
import { createPlanJobs, type PlanAddJob } from './planAddJobs';


/** Действия листа «В план»: добавить пункты (по одному вызову на пункт) выбранным клиентам и отменить только что добавленное. */
export function usePlanAdd({ added, setAdded, onAdded }: {
  /** id добавленных пунктов; null — ещё не добавляли. */
  added: number[] | null; setAdded: (ids: number[] | null) => void; onAdded?: () => void;
}) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const run = async (work: () => Promise<number[] | null>, log: string, failed: string) => {
    if (busy) return;
    setBusy(true);
    setError('');
    try {
      const next = await work();
      onAdded?.();
      if (alive.current) setAdded(next);
    } catch (e) {
      reportClientError({ message: log, section: 'therapist.plan', error: e });
      if (alive.current) setError(failed);
    } finally {
      if (alive.current) setBusy(false);
    }
  };
  return {
    busy, error,
    save: (jobs: PlanAddJob[]) => (jobs.length === 0 ? Promise.resolve() : run(() => createPlanJobs(jobs, (left, e) => {
      reportClientError({ message: 'therapy plan add from guide failed', section: 'therapist.plan', error: e });
      setError(`Не удалось добавить ${left} из ${jobs.length} — остальное уже в плане`);
    }), 'therapy plan add from guide failed', 'Не удалось добавить в план')),
    undo: () => run(async () => {
      const ids = added ?? [];
      const done = await Promise.allSettled(ids.map((id) => api.deletePlanItem(id)));
      const left = ids.filter((_, i) => done[i].status === 'rejected');
      // убралось не всё — повтор отмены тронет только оставшееся
      if (left.length > 0) { setAdded(left); throw new Error('undo incomplete'); }
      return null;
    }, 'therapy plan add undo failed', 'Не удалось отменить — пункт можно убрать во вкладке «План работы»'),
  };
}
