import { useCallback, useEffect, useRef } from 'react';
import { useNodesInitialized, useReactFlow, useReactFlowStoreApi } from '@xyflow/react';
import { FIT_PADDING, READABLE_ZOOM, mainNodeId, viewerFitPlan } from './viewerFit';

// В @xyflow/react 13 число в padding — пиксели (0.12 → 0px), доля холста — только процентом.
const FIT_VIEW_PADDING: `${number}%` = `${Math.round(FIT_PADDING * 100)}%`;

/**
 * Вид карты у клиента: при открытии — целиком или читаемым фрагментом вокруг главной фигуры
 * (viewerFit.ts), с `fitAll` всегда целиком; `showAll` — кнопка «показать всё». Ждёт, пока холст измерит фигуры.
 */
export function useViewerFit(fitAll = false): { showAll: () => void } {
  const { fitView, getNodes, getEdges, getNodesBounds, setCenter } = useReactFlow();
  const { optionsStore } = useReactFlowStoreApi();
  const ready = useNodesInitialized();
  const opened = useRef(false);

  const showAll = useCallback(() => { void fitView({ padding: FIT_VIEW_PADDING }); }, [fitView]);

  useEffect(() => {
    if (!ready || opened.current) return;
    opened.current = true;
    const nodes = getNodes();
    const pane = optionsStore.getState().domNode?.getBoundingClientRect();
    if (!pane || nodes.length === 0) return;
    const bounds = getNodesBounds(nodes);
    const main = nodes.find((n) => n.id === mainNodeId(nodes, getEdges()));
    if (fitAll || !main || viewerFitPlan({ w: pane.width, h: pane.height }, { w: bounds.width, h: bounds.height }) === 'all') { showAll(); return; }
    const box = getNodesBounds([main]);
    void setCenter(box.x + box.width / 2, box.y + box.height / 2, { zoom: READABLE_ZOOM });
  }, [ready, getNodes, getEdges, getNodesBounds, setCenter, optionsStore, showAll, fitAll]);

  return { showAll };
}
