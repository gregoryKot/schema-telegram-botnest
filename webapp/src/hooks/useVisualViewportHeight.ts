import { useEffect, useState, type CSSProperties } from 'react';

export interface VisualViewportBox { height: number; offsetTop: number }

function read(): VisualViewportBox | null {
  const vv = typeof window === 'undefined' ? null : window.visualViewport;
  return vv ? { height: Math.round(vv.height), offsetTop: Math.round(vv.offsetTop) } : null;
}

/**
 * Видимая область окна: экранная клавиатура сжимает и сдвигает её, а не окно. Лист во весь экран
 * берёт отсюда высоту, чтобы низ не уходил под клавиатуру. Нет visualViewport — null (запасное в CSS).
 */
export function useVisualViewportHeight(): VisualViewportBox | null {
  const [box, setBox] = useState(read);
  useEffect(() => {
    const vv = window.visualViewport;
    if (!vv) return;
    const update = () => setBox((prev) => {
      const next = read();
      return prev && next && prev.height === next.height && prev.offsetTop === next.offsetTop ? prev : next;
    });
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, []);
  return box;
}

/**
 * Переменные подложки листа и диалога: --vvt — сдвиг видимой области, --kb — сколько снизу закрыла клавиатура (подложка поднимается над ней),
 * --vvh — видимая высота. При увеличении щипком видимая область мала без клавиатуры — тогда ничего не ставим.
 */
export function sheetViewportVars(box: VisualViewportBox | null, layoutHeight: number, scale: number): CSSProperties {
  if (!box || scale > 1.01) return {};
  const covered = Math.max(0, layoutHeight - box.offsetTop - box.height);
  return { '--vvt': `${box.offsetTop}px`, '--vvh': `${box.height}px`, '--kb': `${covered}px` } as CSSProperties;
}

export function useSheetViewportVars(): CSSProperties {
  const box = useVisualViewportHeight();
  return sheetViewportVars(box, document.documentElement.clientHeight, window.visualViewport?.scale ?? 1);
}
