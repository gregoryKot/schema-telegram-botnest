// Что из карт режимов закрыто от клиента решением о схеме случая
// (client-concept-view.ts): карта вида «Концептуализация» — пока выключен
// «Показать клиенту», узел «Опыт детства» (истоки) — всегда и на любой карте.
// Скрывается именно тип узла `origin`; текст в других фигурах терапевт пишет сам.
import type { PrismaService } from '../prisma/prisma.service';
import type { ModeMapKind } from './mode-map-kinds';

const CONCEPT_KIND: ModeMapKind = 'concept';

/**
 * Из карт клиента — те, чей вид ему открыт. Карта «Концептуализация» собрана из
 * схемы случая и видна, только пока её автор держит включённым «Показать
 * клиенту»; остальные рисуются на сессии и видны сразу. Один фильтр на список,
 * карту по id и выгрузку.
 */
export async function clientVisibleMaps<
  T extends { therapistId: bigint; kind: string },
>(prisma: PrismaService, clientId: bigint, rows: T[]): Promise<T[]> {
  if (!rows.some((r) => r.kind === CONCEPT_KIND)) return rows;
  const shared = await prisma.clientConceptualization.findMany({
    where: { clientId, sharedWithClientAt: { not: null } },
    select: { therapistId: true },
  });
  const open = new Set(shared.map((c) => c.therapistId.toString()));
  return rows.filter(
    (r) => r.kind !== CONCEPT_KIND || open.has(r.therapistId.toString()),
  );
}

type Obj = Record<string, unknown>;
const isObj = (v: unknown): v is Obj => typeof v === 'object' && v !== null;
const isOriginNode = (node: unknown): node is Obj =>
  isObj(node) && node.type === 'origin';

/** Узлы и рёбра карты без истоков: рёбра к убранным узлам уходят вместе с ними. */
export function withoutOrigins(
  nodes: unknown,
  edges: unknown,
): { nodes: unknown; edges: unknown } {
  if (!Array.isArray(nodes)) return { nodes, edges };
  const hidden = new Set(nodes.filter(isOriginNode).map((n) => n.id));
  const touchesHidden = (e: unknown) =>
    isObj(e) && (hidden.has(e.source) || hidden.has(e.target));
  return {
    nodes: nodes.filter((n) => !isOriginNode(n)),
    edges: Array.isArray(edges)
      ? edges.filter((e) => !touchesHidden(e))
      : edges,
  };
}
