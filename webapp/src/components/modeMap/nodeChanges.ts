import type { NodeChange } from '@xyflow/react';

/** Разбор пачки изменений нод: начало/конец перетаскивания или ресайза, id ресайзнутых. */
export function classifyNodeChanges(changes: NodeChange[]): { startMove: boolean; endMove: boolean; resizedIds: string[] } {
  const startMove = changes.some(c =>
    (c.type === 'position' && c.dragging === true) ||
    (c.type === 'dimensions' && c.resizing === true));
  const endMove = changes.some(c =>
    (c.type === 'position' && c.dragging === false) ||
    (c.type === 'dimensions' && c.resizing === false));
  const resizedIds = changes.filter(c => c.type === 'dimensions' && c.resizing === true).map(c => c.id);
  return { startMove, endMove, resizedIds };
}
