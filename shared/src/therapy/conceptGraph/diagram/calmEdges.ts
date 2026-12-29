// Жгут связей «режим ⇄ схема» на схеме терапевта: когда их много, они тише, пока фигура не выбрана
// (выбранная возвращает свои в полную силу — edgeOpacity).
import type { DiagramEdge } from './diagramTypes';

/** Сколько связей ещё читаются по отдельности. */
const CROWD = 12;
const CROWD_DIM = 0.4;

export function calmEdges(edges: DiagramEdge[]): DiagramEdge[] {
  if (edges.filter((e) => e.kind === 'link').length <= CROWD) return edges;
  return edges.map((e) =>
    e.kind === 'link' ? { ...e, opacity: e.opacity * CROWD_DIM } : e,
  );
}
