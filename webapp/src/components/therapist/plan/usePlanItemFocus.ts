// Пункт плана из адреса (`?item=<id>`, clientObjectParam): подсвечен и прокручен в вид.
import { useEffect, useRef } from 'react';
import type { PlanItem } from '../../../../../shared/src/therapy/plan/planItem';
import { useCardObjectId } from '../clientObjectParam';

/** id подсвеченного пункта; пункта нет (удалён, чужой) — параметр снят, открыта просто вкладка. */
export function usePlanItemFocus(items: readonly PlanItem[] | null): number | null {
  const [id, setId] = useCardObjectId('item');
  const found = id !== null && items !== null && items.some((i) => i.id === id);
  const scrolled = useRef(false);
  useEffect(() => {
    if (items === null || id === null) return;
    if (!found) { setId(null); return; }
    if (scrolled.current) return;
    scrolled.current = true;
    document.querySelector('.pl-item--focus')?.scrollIntoView?.({ block: 'center' });
  }, [items, id, found]); // eslint-disable-line react-hooks/exhaustive-deps
  return found ? id : null;
}
