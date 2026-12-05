import { useEffect, useRef } from 'react';
import { useNodesInitialized, useReactFlow, useReactFlowStoreApi, type Viewport } from '@xyflow/react';

/** Пустая карта пары: граница дорожек — x=0 холста, при виде (0,0) она у левого края. Ждём замера холста. */
function centerCouple(width: () => number, setViewport: (vp: Viewport) => void, tries = 30): void {
  const w = width();
  if (w > 0) setViewport({ x: w / 2, y: 0, zoom: 1 });
  else if (tries > 0) requestAnimationFrame(() => centerCouple(width, setViewport, tries - 1));
}

/**
 * Открытие карты: сохранённый вид, иначе «Показать всё» с отступами под панели (у fitView-пропа их нет —
 * подсказки справа закрывали фигуры). Пустую карту не подгоняем: первая фигура ложится без зума,
 * у пары — со срединой холста посередине экрана.
 */
export function useInitialViewport(vpKey: string, kind: string, nodeCount: number, fit: (ms: number) => void): void {
  const { setViewport } = useReactFlow();
  const { optionsStore } = useReactFlowStoreApi();
  const nodesReady = useNodesInitialized();
  const restored = useRef(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  useEffect(() => {
    if (restored.current) return;
    let saved: Viewport | null = null;
    try { saved = JSON.parse(localStorage.getItem(vpKey) ?? 'null'); } catch { saved = null; }
    if (saved) { const vp = saved; restored.current = true; timer.current = setTimeout(() => setViewport(vp), 0); }
    else if (nodeCount === 0) {
      restored.current = true;
      if (kind === 'couple') centerCouple(() => optionsStore.getState().domNode?.getBoundingClientRect().width ?? 0, setViewport);
    } else if (nodesReady) { restored.current = true; fit(0); }
  }, [vpKey, setViewport, nodesReady, nodeCount, fit, kind, optionsStore]);
}
