import { NodeResizer } from '@xyflow/react';
import { useNodeActions } from '../modeMapActions';
import { SIZE_MIN } from './nodeSize';

// Ручки размера у выбранной фигуры — только в редакторе (у клиента действий редактора и выделения нет).
// Размер уходит в data.size (nodeSize.ts, foldResized в ModeMapCanvas); вид ручек — .mm2-rs-* в modemap-paper.css.
export function NodeSizer({ selected }: { selected?: boolean }) {
  const actions = useNodeActions();
  return <NodeResizer isVisible={!!selected && !!actions} minWidth={SIZE_MIN.w} minHeight={SIZE_MIN.h}
    handleClassName="mm2-rs-handle" lineClassName="mm2-rs-line" />;
}
