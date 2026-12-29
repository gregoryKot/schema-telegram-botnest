import { useCallback, useState } from 'react';
import { useAsyncData } from '../../hooks/useAsyncData';
import type { TherapyClientSummary } from '../../api';
import type { PlanItem } from '../../../../shared/src/therapy/plan/planItem';
import { buildPathView } from './plan/path/pathView';
import { sheetItems } from './plan/session/sessionModel';
import { sheetClock } from './plan/session/sheetClock';
import { savePlanStatus } from './plan/planWrites';
import { loadSessionPlan, reportSessionPlan, type SessionPlanData } from './sessionPlanLoad';

/** Дела листа ближайшей сессии для «Новой заметки»; `selected` — отметки черновика, `reloadKey` — сигнал перечитать,
 *  `seed` — план карточки: пункты видны до ответа и не сдвигают «Сохранить». */
export function useSessionPlan(
  client: TherapyClientSummary | null, notes: readonly { createdAt: string }[],
  selected: number[], onChange: (ids: number[]) => void, reloadKey: string,
  seed: SessionPlanData | null = null,
) {
  const clientId = client?.urlCode;
  const fetcher = useCallback(
    () => (clientId == null ? Promise.resolve(null) : loadSessionPlan(clientId)),
    [clientId, reloadKey], // eslint-disable-line react-hooks/exhaustive-deps -- reloadKey: сигнал перечитать
  );
  const { data, reload } = useAsyncData<SessionPlanData | null>(fetcher, seed, clientId);
  const [reopened, setReopened] = useState<readonly number[]>([]); // снятые «сделано», пока список не перечитан
  const [error, setError] = useState('');

  const view = data?.path ? buildPathView(data.path, [], []) : null;
  const items = sheetItems(data?.items ?? [], sheetClock(client, notes), view?.rows[view.openIndex]?.phase.id ?? null);
  const wasDone = (i: PlanItem) => i.status === 'done' && !reopened.includes(i.id);
  const checked = (i: PlanItem) => wasDone(i) || selected.includes(i.id);

  function toggle(item: PlanItem) {
    const rest = selected.filter((id) => id !== item.id);
    if (!wasDone(item)) return onChange(checked(item) ? rest : [...rest, item.id]);
    onChange(rest);
    setError('');
    setReopened((ids) => [...ids, item.id]);
    savePlanStatus(item, 'active').catch((e: unknown) => {
      setReopened((ids) => ids.filter((id) => id !== item.id));
      setError('Не удалось снять отметку');
      reportSessionPlan('session plan unmark failed', e);
    });
  }
  const fresh = items.filter((i) => !wasDone(i) && selected.includes(i.id));
  return {
    loading: clientId != null && data === null,
    data, items, checked, toggle, error, reload,
    /** Отмеченные в этой заметке: сделанное раньше на плане само её не создаёт. */
    fresh, hasMarks: data?.failed ? selected.length > 0 : fresh.length > 0,
    // список не пришёл — отметки черновика не теряем: чужие id сервер отбросит
    doneIds: data?.failed ? selected : items.filter(checked).map((i) => i.id),
  };
}
