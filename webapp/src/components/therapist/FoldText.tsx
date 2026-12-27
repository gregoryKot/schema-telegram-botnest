import { useLayoutEffect, useRef, useState, type ReactNode } from 'react';
import '../../styles/fold-text.css';

/** С какой длины текст может сворачиваться: около пяти строк на телефоне. */
export const FOLD_FROM = 320;

/** Длинный текст терапевта: начало видно сразу, целиком — по кнопке, чтобы одна запись не занимала много экранов.
 *  В широкой колонке тот же текст влезает целиком: тогда ни растворения, ни кнопки. */
export function FoldText({ length, what, children }: { length: number; what: string; children: ReactNode }) {
  const [open, setOpen] = useState(false);
  const [fits, setFits] = useState(false);
  const box = useRef<HTMLSpanElement>(null);
  const closed = length > FOLD_FROM && !open;
  useLayoutEffect(() => {
    const el = box.current;
    if (!el || !closed) return;
    const measure = () => { if (el.clientHeight > 0) setFits(el.scrollHeight <= el.clientHeight + 1); };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const watch = new ResizeObserver(measure);
    watch.observe(el);
    return () => watch.disconnect();
  }, [closed, length]);
  if (length <= FOLD_FROM) return <>{children}</>;
  const cls = !closed ? 'ft' : fits ? 'ft ft--closed ft--fits' : 'ft ft--closed';
  return (
    <>
      <span ref={box} className={cls}>{children}</span>
      {!(closed && fits) && (
        <button type="button" className="ds-link ft-more" aria-expanded={open} aria-label={`${open ? 'Свернуть' : 'Показать целиком'}: ${what}`} onClick={() => setOpen((v) => !v)}>
          {open ? 'Свернуть' : 'Показать целиком'}
        </button>
      )}
    </>
  );
}
