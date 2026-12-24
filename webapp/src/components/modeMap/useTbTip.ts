import { useEffect, useRef, useState, type KeyboardEvent } from 'react';
import { lastInputWasKeyboard } from '../../hooks/useQuietFocus';

/** Первая подсказка ждёт, чтобы не мигать под проходящей мышью; соседняя, пока ряд «прогрет», — сразу. */
export const TIP_DELAY_MS = 400;
export const TIP_WARM_MS = 300;

let openTips = 0;
let warmUntil = 0;

/** Где нет наведения (касание), подсказки нет: она залипала бы после тапа. */
const canHover = () => window.matchMedia?.('(hover: hover)')?.matches !== false;

/** Подсказка кнопки тулбара: мышь — с задержкой, фокус с клавиатуры — сразу; нажатие и Escape убирают. */
export function useTbTip(disabled?: boolean) {
  const [shown, setShown] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  const hide = () => { clearTimeout(timer.current); setShown(false); };
  // У отключённой кнопки mouseleave может не прийти — подсказку гасим сами, не дожидаясь.
  if (disabled && shown) setShown(false);
  useEffect(() => { if (disabled) clearTimeout(timer.current); }, [disabled]);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (!shown) return;
    openTips++;
    return () => { openTips--; warmUntil = Date.now() + TIP_WARM_MS; };
  }, [shown]);
  const handlers = {
    onMouseEnter: () => {
      if (!canHover()) return;
      clearTimeout(timer.current);
      if (openTips > 0 || Date.now() < warmUntil) setShown(true);
      else timer.current = setTimeout(() => setShown(true), TIP_DELAY_MS);
    },
    onMouseLeave: hide,
    onPointerDown: hide,
    onFocus: () => { if (lastInputWasKeyboard() && canHover()) setShown(true); },
    onBlur: hide,
    onKeyDown: (e: KeyboardEvent) => { if (e.key === 'Escape' || e.key === 'Enter' || e.key === ' ') hide(); },
  };
  return { shown, handlers };
}
