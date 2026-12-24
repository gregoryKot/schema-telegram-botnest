import { useEffect } from 'react';

// Прыжок к якорю — `behavior: 'instant'` ('auto' берёт smooth из CSS) и повторами: вёрстка едет после маунта
// (шрифты, картинки, анимации); элемент каждый раз ищем заново, плюс прыжок по готовности шрифтов.
const RETRY_DELAYS_MS = [0, 150, 400, 900, 1600, 2500];

export function useHashJump(): void {
  useEffect(() => {
    const id = window.location.hash.slice(1);
    if (!id) return;

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    const jump = () => {
      if (cancelled) return;
      const el = document.getElementById(id);
      el?.scrollIntoView({ behavior: 'instant', block: 'start' });
    };

    // Живое действие человека — сигнал «дальше сам» — отменяет оставшиеся
    // прыжки, иначе экран дёрнется прямо под рукой во время скролла/тапа.
    // pointerdown — отдельно от touchstart: перетаскивание ползунка
    // скроллбара мышью не даёт ни wheel, ни touchstart.
    const cancel = () => { cancelled = true; };
    window.addEventListener('wheel', cancel, { passive: true });
    window.addEventListener('touchstart', cancel, { passive: true });
    window.addEventListener('pointerdown', cancel);
    window.addEventListener('keydown', cancel);

    for (const delay of RETRY_DELAYS_MS) timers.push(setTimeout(jump, delay));
    // load может случиться ещё до маунта эффекта (кэш, быстрая сеть) —
    // таймеры выше на этот случай не полагаются на событие вообще.
    window.addEventListener('load', jump);
    // Шрифты — самый частый источник позднего сдвига разметки (замер выше):
    // document.fonts отсутствует в jsdom, поэтому строго через `?.`; jump сам
    // проверяет cancelled, поэтому результат промиса не нужен — только void
    // от no-floating-promises.
    void document.fonts?.ready.then(jump);

    return () => {
      cancelled = true;
      for (const t of timers) clearTimeout(t);
      window.removeEventListener('load', jump);
      window.removeEventListener('wheel', cancel);
      window.removeEventListener('touchstart', cancel);
      window.removeEventListener('pointerdown', cancel);
      window.removeEventListener('keydown', cancel);
    };
  }, []);
}
