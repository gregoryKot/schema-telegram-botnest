// Пункт плана из адреса (`?item=<id>`, clientObjectParam): подсвечен и прокручен в вид.
import { useMemo } from 'react';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { useCardObjectFocus } from '../useCardObjectFocus';

/** id подсвеченного пункта; пункта нет (удалён, чужой) — параметр снят, открыта просто вкладка. */
export function usePlanItemFocus(items: readonly PlanItem[] | null): number | null {
  const ids = useMemo(() => items && items.map((i) => i.id), [items]);
  return useCardObjectFocus('item', ids, '.ps-row.is-focus');
}
