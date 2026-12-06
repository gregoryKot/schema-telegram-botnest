import type { YsqHistoryEntry } from '../../../../shared/src/apiTypes';
import { momentDayKey } from '../../utils/format';

export interface YsqPoint { avg: number; day: string } // day — YYYY-MM-DD
export interface YsqDynamicsRow {
  id: string;
  name: string;
  first: YsqPoint | null; // первый замер с баллом; null — если он же последний или замеров нет
  last: YsqPoint | null;
  delta: number | null; // последний минус первый, до десятых
}

/** «Было → стало» по каждой схеме топа: первый и последний замер с ответами (avg > 0), хронология — от старых к новым. */
export function buildYsqDynamics(chronHist: readonly YsqHistoryEntry[], top: readonly { id: string; name: string }[]): YsqDynamicsRow[] {
  return top.map(({ id, name }) => {
    const points: YsqPoint[] = [];
    for (const run of chronHist) {
      const avg = run.scores.find(s => s.id === id)?.avg;
      if (avg != null && avg > 0) points.push({ avg, day: momentDayKey(run.completedAt) });
    }
    const last = points[points.length - 1] ?? null;
    const first = points.length > 1 ? points[0] : null;
    const delta = first && last ? Math.round((last.avg - first.avg) * 10) / 10 : null;
    return { id, name, first, last, delta };
  });
}
