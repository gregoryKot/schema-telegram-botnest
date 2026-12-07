import type { DragEvent } from 'react';
import { PLAN_ITEM_DRAG_TYPE } from './path/phaseDrop';

/** Перетаскивание строки на фазу — только когда фазы переданы (раскладка «По фазам») и строка не правится. */
export const rowDragProps = (id: number, enabled: boolean) => ({
  draggable: enabled,
  onDragStart: enabled ? (e: DragEvent) => { e.dataTransfer.setData(PLAN_ITEM_DRAG_TYPE, String(id)); e.dataTransfer.effectAllowed = 'move'; } : undefined,
});
