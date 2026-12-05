import { decryptRecord } from '../utils/crypto';
import { MODE_MAP_SCHEMA } from './client-mode-map';

// Строка списка карт терапевта: превью показывает число фигур — отдаём его здесь,
// чтобы список не грузил каждую карту целиком.
export const MODE_MAP_LIST_SELECT = {
  id: true,
  title: true,
  kind: true,
  createdAt: true,
  updatedAt: true,
  nodes: true,
} as const;

export function toModeMapListItem<T extends { nodes: unknown }>(row: T) {
  const { nodes, ...meta } = decryptRecord(row, MODE_MAP_SCHEMA);
  return { ...meta, nodeCount: Array.isArray(nodes) ? nodes.length : 0 };
}
