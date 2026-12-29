import { whenKeyboardSettled } from './keyboardSettled';

// Тап по кнопке сам уводит фокус из поля: панель, вернувшаяся до mouseup, встаёт под палец и съедает клик.
let pressing = false;
if (typeof document !== 'undefined') {
  document.addEventListener('mousedown', () => { pressing = true; }, true);
  document.addEventListener('mouseup', () => { pressing = false; }, true);
}

/** Как whenKeyboardSettled, но не раньше конца нажатия. Возвращает отмену. */
export function whenKeyboardSettledAfterPress(cb: () => void): () => void {
  let timer: ReturnType<typeof setTimeout> | undefined;
  const release = () => { timer = setTimeout(cb, 0); }; // click приходит сразу за mouseup
  const cancel = whenKeyboardSettled(() => {
    if (pressing) document.addEventListener('mouseup', release, { once: true });
    else cb();
  });
  return () => { cancel(); document.removeEventListener('mouseup', release); clearTimeout(timer); };
}
