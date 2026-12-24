import { MarkerType, type Node, type Edge } from '@xyflow/react';
import type { ModeMapNode, ModeMapEdge } from '../api';

export type FlowNode = Node<Record<string, unknown>>;
export type FlowEdge = Edge<Record<string, unknown>>;

export function edgeColor(d?: ModeMapEdge['data']): string {
  // Colour is set explicitly by the user (the connection type only drives the label); neutral grey is the default.
  if (d?.color) return d.color;
  return 'rgba(var(--fg-rgb),0.55)';
}

export const EDGE_WIDTH_PX: Record<string, number> = { thin: 1.5, normal: 2.25, bold: 3.5 };

export function makeMarker(color: string, width?: string) {
  const s = (EDGE_WIDTH_PX[width ?? 'normal'] ?? 2.25);
  const m = 8.5 + s * 1.1;  // slim, proportional arrowhead
  return { type: MarkerType.ArrowClosed, color, width: m, height: m };
}

function dashArray(style?: string): string | undefined {
  if (style === 'dashed') return '7 5';
  if (style === 'dotted') return '1.5 5';
  return undefined; // solid
}

export function edgeStyle(color: string, lineStyle?: string, width?: string): React.CSSProperties {
  const w = EDGE_WIDTH_PX[width ?? 'normal'] ?? 3;
  return { stroke: color, strokeWidth: w, strokeDasharray: dashArray(lineStyle), strokeLinecap: 'round' };
}

export function toFlowEdges(edges: ModeMapEdge[]): FlowEdge[] {
  return edges.map(e => {
    const d = e.data as ModeMapEdge['data'];
    const color = edgeColor(d);
    return {
      id: e.id, source: e.source, target: e.target,
      sourceHandle: e.sourceHandle ?? undefined,
      targetHandle: e.targetHandle ?? undefined,
      label: e.label || undefined,
      data: e.data as Record<string, unknown>,
      type: 'floating',
      style: edgeStyle(color, d?.lineStyle, d?.width),
      markerEnd: makeMarker(color, d?.width),
      markerStart: d?.bidirectional ? makeMarker(color, d?.width) : undefined,
      ...(`${e.sourceHandle}${e.targetHandle}`.includes('need:') ? { zIndex: 1000 } : {}), // к сектору колеса: поверх колеса и когда оно выделено
      ...(e.label ? { labelStyle: { fontSize: '0.6875rem', fill: 'var(--text-sub)' }, labelBgStyle: { fill: 'var(--bg-elev)', fillOpacity: 0.85 } } : {}),
    };
  });
}

// Nodes auto-size to their content, so text never overflows (saved width/height are ignored on purpose).
// The needs circle sits UNDER its pills (zIndex -1); fromFlowNodes keeps no zIndex — it follows the type.
export function toFlowNodes(nodes: ModeMapNode[]): FlowNode[] {
  return nodes.map(n => ({
    id: n.id, type: n.type, position: n.position,
    data: n.data as Record<string, unknown>, ...(n.type === 'needs' ? { zIndex: -1 } : {}),
  }));
}

export function fromFlowNodes(nodes: FlowNode[]): ModeMapNode[] {
  return nodes.map(n => ({
    id: n.id, type: n.type as ModeMapNode['type'], position: n.position,
    data: n.data as unknown as ModeMapNode['data'],
  }));
}

export function fromFlowEdges(edges: FlowEdge[]): ModeMapEdge[] {
  return edges.map(e => ({
    id: e.id, source: e.source, target: e.target,
    sourceHandle: e.sourceHandle ?? null,
    targetHandle: e.targetHandle ?? null,
    label: e.label as string | undefined,
    data: e.data as unknown as ModeMapEdge['data'],
  }));
}
