// Объект карточки из адреса (clientObjectParam): подсвечен и один раз прокручен в вид.
import { useEffect, useRef } from 'react';
import { useCardObjectId, type CardObjectParam } from './clientObjectParam';

/** id подсвеченного объекта из `ids` (null — ещё грузятся); объекта нет (удалён, чужой) — параметр снят, открыта просто вкладка. */
export function useCardObjectFocus(name: CardObjectParam, ids: readonly number[] | null, focusSelector: string): number | null {
  const [id, setId] = useCardObjectId(name);
  const found = id !== null && ids !== null && ids.includes(id);
  const scrolled = useRef(false);
  useEffect(() => {
    if (ids === null || id === null) return;
    if (!found) { setId(null); return; }
    if (scrolled.current) return;
    scrolled.current = true;
    document.querySelector(focusSelector)?.scrollIntoView?.({ block: 'center' });
  }, [ids, id, found]); // eslint-disable-line react-hooks/exhaustive-deps
  return found ? id : null;
}
