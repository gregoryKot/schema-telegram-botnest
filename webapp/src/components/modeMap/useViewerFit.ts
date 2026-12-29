import { useCallback, useEffect, useRef } from 'react';
import { useNodesInitialized, useReactFlow, useReactFlowStoreApi } from '@xyflow/react';
import { FIT_PADDING, READABLE_ZOOM, mainNodeId, viewerFitPlan } from './viewerFit';
import { leftmost, phoneStartView } from './phoneStart';
// В @xyflow/react 13 число в padding — пиксели (0.12 → 0px), доля холста — только процентом.
const FIT_VIEW_PADDING: `${number}%` = `${Math.round(FIT_PADDING * 100)}%`;

/** Начальный вид: целиком или фрагмент у главной фигуры (viewerFit.ts), с `phone` — у левой (phoneStart.ts); `showAll` — «вписать». */
export function useViewerFit(phone = false): { showAll: () => void } {
  const { fitView, getNodes, getEdges, getNodesBounds, setCenter, setViewport } = useReactFlow();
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
    const start = phone ? phoneStartView({ w: pane.width, h: pane.height }, { w: bounds.width, h: bounds.height }, getNodesBounds([leftmost(nodes)])) : null;
    if (start) { if (start === 'all') showAll(); else void setViewport(start); return; }
    const main = nodes.find((n) => n.id === mainNodeId(nodes, getEdges()));
    if (!main || viewerFitPlan({ w: pane.width, h: pane.height }, { w: bounds.width, h: bounds.height }) === 'all') { showAll(); return; }
    const box = getNodesBounds([main]);
    void setCenter(box.x + box.width / 2, box.y + box.height / 2, { zoom: READABLE_ZOOM });
  }, [ready, getNodes, getEdges, getNodesBounds, setCenter, setViewport, optionsStore, showAll, phone]);

  return { showAll };
}
