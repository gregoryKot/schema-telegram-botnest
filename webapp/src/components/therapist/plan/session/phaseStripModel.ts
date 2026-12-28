// Лента фаз: слова состояний и проверка, помещаются ли подписи.
import { useLayoutEffect, useRef, useState } from 'react';
import type { PhaseRow } from '../path/pathView';

export const stateOf = (row: PhaseRow) => (row.done ? 'done' : row.current ? 'now' : 'ahead');
export const STATE_WORD = { done: 'пройдена', now: 'идёт сейчас', ahead: 'впереди' } as const;

/** Уже этого отрезок подпись не вмещает: лента остаётся без подписей, а фазу называет строка под ней. */
const MIN_LABEL_PX = 96;

/** Тесно ли подписям. Меряется ширина самой ленты — она не зависит от того, видны ли подписи. */
export function useCrowded(count: number) {
  const ref = useRef<HTMLOListElement>(null);
  const [crowded, setCrowded] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => setCrowded(el.clientWidth > 0 && el.clientWidth / count < MIN_LABEL_PX);
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [count]);
  return { ref, crowded };
}
