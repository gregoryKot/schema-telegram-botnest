import { useState } from 'react';
import { todayStr } from '../../../../../../shared/src/utils/format';
import type { SessionPick } from '../../../../../../shared/src/therapy/path/fillSession';
import { needsAsk, type PhaseRow } from '../path/pathView';
import type { PathState } from '../path/usePath';
import type { PlanItems } from '../usePlanItems';

/** Переход, старт, завершение и возврат фазы: вопрос, где нужен, и первые дела новой фазы на сессию. */
export function usePhaseStep(path: PathState, plan: PlanItems, rows: PhaseRow[], fillFor: (row: PhaseRow) => SessionPick[], onMoved: () => void) {
  const [asking, setAsking] = useState<PhaseRow | null>(null);
  const [closedId, setClosedId] = useState<number | null>(null); // только что закрытая фаза: рядом «Вернуть»
  const justClosed = rows.find((r) => r.phase.id === closedId && r.action === 'reopen') ?? null;

  const run = async (row: PhaseRow): Promise<boolean> => {
    // переход — днём терапевта: он отмечает, когда фаза началась на деле
    const today = todayStr();
    let ok: boolean;
    if (row.action === 'start') ok = await path.startPhase(row.phase, today);
    else if (row.action === 'reopen') ok = await path.reopen(row.phase.id);
    else if (row.action === 'advance') ok = await path.advance(row.phase, today);
    else ok = await path.finishPhase(row.phase, today);
    if (!ok) return false;
    if (row.action === 'reopen') plan.reload(); // сервер вернул дела отменённой фазы в «намечено»
    const next = row.action === 'start' ? row : row.action === 'advance' ? rows[row.index + 1] : undefined;
    const picks = next ? fillFor(next) : [];
    if (next && picks.length > 0) await plan.take(picks, next.phase.id);
    onMoved();
    setClosedId(row.action === 'advance' || row.action === 'finish' ? row.phase.id : null);
    return true;
  };
  const act = (row: PhaseRow) => {
    if (needsAsk(row, todayStr())) { path.clearError(); setAsking(row); } else void run(row);
  };
  return { act, run, asking, justClosed, cancel: () => setAsking(null) };
}
