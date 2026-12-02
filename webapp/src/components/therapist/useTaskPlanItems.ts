import { useEffect, useMemo, useState } from 'react';
import { api, type UserId, type UserTask } from '../../api';

/** id задания → пункт плана клиента, из которого оно выдано; плана не просили, пока заданий нет. Сбой — пустая карта. */
export function useTaskPlanItems(clientId: UserId | undefined, tasks: readonly UserTask[]): ReadonlyMap<number, string> {
  const [items, setItems] = useState<{ taskId: number | null; text: string }[]>([]);
  const has = tasks.length > 0;
  const reloadKey = tasks.map((t) => t.id).join(',');
  useEffect(() => {
    if (clientId == null || !has) return;
    let alive = true;
    api.getTherapyPlan(clientId).then((list) => { if (alive) setItems(list); }, () => {});
    return () => { alive = false; };
  }, [clientId, has, reloadKey]);
  return useMemo(() => new Map(items.flatMap((i) => (i.taskId == null ? [] : [[i.taskId, i.text] as const]))), [items]);
}
