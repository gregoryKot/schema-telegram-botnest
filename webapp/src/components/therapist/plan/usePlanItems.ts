import { useCallback, useEffect, useRef, useState } from 'react';
import { useAsyncData } from '../../../hooks/useAsyncData';
import { api, reportClientError, type UserId } from '../../../api';
import type { PlanItemPatch } from '../../../../../shared/src/therapy/plan/planApi';
import type { PlanItem, PlanStatus } from '../../../../../shared/src/therapy/plan/planItem';
import { trackPlanItemStatus } from '../../../../../shared/src/share/planAnalytics';
import { editGate } from './editGate';
import { phaseActions } from './planPhaseActions';

/**
 * План работы открытого клиента (#1337): загрузка и правки. `items === null` — ещё грузится; `failed` — план
 * не пришёл (сбой ≠ пусто: пустое состояние не показывается). Правка идёт строго по одной: пока запрос в пути
 * (`busyId`; `'new'` — добавление), строки закрыты и второй запрос не уходит. Отказ виден в `error`. Статус
 * меняется сразу и откатывается при отказе. `pendingLinks` — задание создано, а отметка в пункте не дошла:
 * «Повторить» шлёт только отметку, второго задания не создаёт.
 * `seed` — план, пришедший с карточкой: вкладка показывает его до ответа; правку поздний ответ не затирает (editGate).
 * Вкладка монтируется с ключом клиента, поэтому поздний ответ прежнего клиента сюда не попадает (`alive`).
 */
export function usePlanItems(clientId: UserId, seed: PlanItem[] | null = null) {
  const [gate] = useState(editGate);
  const fetcher = useCallback(async () => {
    try {
      return await gate.read(() => api.getTherapyPlan(clientId));
    } catch (e) {
      reportClientError({ message: 'therapy plan load failed', section: 'therapist.plan', error: e });
      throw e;
    }
  }, [clientId, gate]);
  const { data: items, failed, retry, setData: setItems } = useAsyncData<PlanItem[] | null>(fetcher, seed, clientId);
  const [busyId, setBusyId] = useState<number | 'new' | null>(null);
  const [error, setError] = useState('');
  const [pendingLinks, setPendingLinks] = useState<Record<number, number>>({});
  const inFlight = useRef(false);
  const alive = useRef(true);
  useEffect(() => { alive.current = true; return () => { alive.current = false; }; }, []);
  const [reloading, setReloading] = useState(false); const reloads = useRef(0);
  /** Перечитать план; пока ответ в пути, правки закрыты (иначе первые дела лягут дважды). */
  const reload = () => {
    reloads.current += 1;
    setReloading(true);
    void retry().finally(() => {
      reloads.current -= 1;
      if (alive.current && reloads.current === 0) setReloading(false);
    });
  };

  const replace = (next: PlanItem) => setItems((prev) => prev && prev.map((i) => (i.id === next.id ? next : i)));

  /** Общий путь правки: занятость, отказ строкой, true — сервер принял. */
  async function run(id: number | 'new', failText: string, work: () => Promise<void>): Promise<boolean> {
    if (inFlight.current || reloads.current > 0) return false;
    inFlight.current = true;
    setBusyId(id);
    setError('');
    try {
      await gate.edit(work);
      return true;
    } catch (e) {
      reportClientError({ message: 'therapy plan change failed', section: 'therapist.plan', error: e });
      if (alive.current) setError(failText);
      return false;
    } finally {
      inFlight.current = false;
      if (alive.current) setBusyId(null);
    }
  }

  const patch = (id: number, body: PlanItemPatch, failText = 'Не удалось сохранить пункт') => run(id, failText, async () => {
    const saved = await api.updatePlanItem(id, body);
    if (alive.current) replace(saved);
  });

  /** Выбор статуса в меню: новый статус виден сразу, отказ возвращает прежний. */
  const setStatus = async (item: PlanItem, status: PlanStatus) => {
    // updatedAt — сразу: по нему отмеченное дело держится на листе сессии.
    replace({ ...item, status, updatedAt: new Date().toISOString() });
    const ok = await patch(item.id, { status });
    if (ok) trackPlanItemStatus(api, status, item.phaseId !== null);
    // Откат — только статуса и в актуальном пункте: остальные поля могли измениться.
    else if (alive.current) setItems((prev) => prev && prev.map((i) => (i.id === item.id ? { ...i, status: item.status } : i)));
  };

  /** «Дать заданием»: задание создано — пункт помнит его id. Отметка не дошла — id ждёт в `pendingLinks`. */
  const linkTask = async (id: number, taskId: number) => {
    setPendingLinks((prev) => ({ ...prev, [id]: taskId }));
    const ok = await patch(id, { taskId }, '');
    if (ok && alive.current) setPendingLinks((prev) => Object.fromEntries(Object.entries(prev).filter(([k]) => Number(k) !== id)));
    return ok;
  };

  const remove = (id: number) => run(id, 'Не удалось удалить пункт', async () => {
    await api.deletePlanItem(id);
    if (alive.current) setItems((prev) => prev && prev.filter((i) => i.id !== id));
  });

  return {
    items, failed, busyId: busyId ?? (reloading ? ('new' as const) : null), error, reload, pendingLinks,
    clearError: () => setError(''),
    ...phaseActions(() => ({ clientId, alive, run, patch, setItems, replace })),
    setStatus, remove, linkTask,
    saveText: (id: number, text: string) => patch(id, { text }),
    /** Повтор отметки «выдано заданием» — только PATCH, без нового задания. */
    retryLink: (id: number) => (pendingLinks[id] != null ? linkTask(id, pendingLinks[id]) : Promise.resolve(false)),
  };
}

export type PlanItems = ReturnType<typeof usePlanItems>;
