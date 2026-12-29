import { useCallback, useMemo } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, type UserId, type UserTask } from '../../api';

type Items = readonly { taskId: number | null; text: string }[];
const NO_ITEMS: Items = [];
/** `seed` — план карточки: строка «из плана» стоит до ответа. id задания → пункт плана клиента, из которого оно выдано; плана не просили, пока заданий нет. Сбой — пустая карта. */
export function useTaskPlanItems(clientId: UserId | undefined, tasks: readonly UserTask[], seed: Items = NO_ITEMS): ReadonlyMap<number, string> {
  const has = tasks.length > 0;
  const reloadKey = tasks.map((t) => t.id).join(',');
  const fetcher = useCallback(async () => (void reloadKey, // сменился набор заданий — план перечитывается
    clientId == null || !has ? idle<Items>() : api.getTherapyPlan(clientId)), [clientId, has, reloadKey]);
  const { data: items } = useAsyncData<Items>(fetcher, seed);
  return useMemo(() => new Map(items.flatMap((i) => (i.taskId == null ? [] : [[i.taskId, i.text] as const]))), [items]);
}
