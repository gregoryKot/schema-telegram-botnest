import { useEffect, useState } from 'react';
import { PLAN_ITEM_DRAG_TYPE } from './phaseDrop';

/** Идёт ли сейчас перетаскивание строки плана: пустая зона «Без фазы» показывается только на это время. */
export function usePlanDragActive() {
  const [active, setActive] = useState(false);
  useEffect(() => {
    const start = (e: DragEvent) => { if (Array.from(e.dataTransfer?.types ?? []).includes(PLAN_ITEM_DRAG_TYPE)) setActive(true); };
    const stop = () => setActive(false);
    document.addEventListener('dragstart', start);
    document.addEventListener('dragend', stop);
    document.addEventListener('drop', stop);
    return () => {
      document.removeEventListener('dragstart', start);
      document.removeEventListener('dragend', stop);
      document.removeEventListener('drop', stop);
    };
  }, []);
  return active;
}
