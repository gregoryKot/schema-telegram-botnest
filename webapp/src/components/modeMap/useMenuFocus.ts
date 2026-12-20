import { useEffect, useRef, type KeyboardEvent } from 'react';

// Фокус контекстного меню: при открытии — на первый пункт, Tab/стрелки ходят по кругу только
// по пунктам, при закрытии фокус возвращается туда, откуда меню открыли.
const items = (el: HTMLElement | null) =>
  Array.from(el?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)') ?? []);

export function useMenuFocus() {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const from = document.activeElement as HTMLElement | null;
    items(ref.current)[0]?.focus();
    return () => { if (from && from.isConnected) from.focus(); };
  }, []);
  const onKeyDown = (e: KeyboardEvent<HTMLDivElement>) => {
    const fwd = e.key === 'ArrowDown' || (e.key === 'Tab' && !e.shiftKey);
    const back = e.key === 'ArrowUp' || (e.key === 'Tab' && e.shiftKey);
    if (!fwd && !back) return;
    e.preventDefault();
    const list = items(ref.current);
    if (list.length === 0) return;
    const i = list.indexOf(document.activeElement as HTMLButtonElement);
    list[(i + (fwd ? 1 : -1) + list.length) % list.length].focus();
  };
  return { ref, onKeyDown };
}
