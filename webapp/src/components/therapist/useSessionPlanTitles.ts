import { useCallback, useMemo } from 'react';
import { idle, useAsyncData } from '../../hooks/useAsyncData';
import { api, type TherapistNote, type UserId } from '../../api';

type Items = { id: number; text: string }[];
const NO_ITEMS: Items = [];
/** id → название пункта плана клиента для подписей записей; плана не просили, пока ни в одной записи нет отметок. Сбой — пустая карта. */
export function useSessionPlanTitles(clientId: UserId | undefined, notes: TherapistNote[]): ReadonlyMap<number, string> {
  const marked = notes.some((n) => (n.planItemIds?.length ?? 0) > 0);
  const reloadKey = notes[0]?.id;
  const fetcher = useCallback(async () => (void reloadKey, // новая запись — план перечитывается
    clientId == null || !marked ? idle<Items>() : api.getTherapyPlan(clientId)), [clientId, marked, reloadKey]);
  const { data: items } = useAsyncData<Items>(fetcher, NO_ITEMS);
  return useMemo(() => new Map(items.map((i) => [i.id, i.text])), [items]);
}
