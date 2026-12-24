import type { CSSProperties } from 'react';
import type { FlowNode } from '../modeMapFlow';
import type { ModeNodeData } from './nodeStyle';
import { clamp } from '../../../../shared/src/utils/clamp';

// Растянутая фигура карты: размер живёт в data.size, рядом с остальным видом фигуры, и уходит на
// сервер вместе с позицией. Ширина — точная, высота — нижняя граница: текст длиннее растит фигуру,
// а меньше текста она не сжимается (минимум даёт CSS-класс фигуры и сам текст).

export const SIZE_MIN = { w: 80, h: 36 };
export const SIZE_MAX = 1200;
const clampSide = (v: number, lo: number) => Math.round(clamp(v, lo, SIZE_MAX));

/** Сохранённый размер, если он годный (старые карты и чужие данные — без размера). */
export function nodeSize(d: Pick<ModeNodeData, 'size'> | undefined): { w: number; h: number } | null {
  const s = d?.size;
  if (!s || !Number.isFinite(s.w) || !Number.isFinite(s.h)) return null;
  return { w: clampSide(s.w, SIZE_MIN.w), h: clampSide(s.h, SIZE_MIN.h) };
}

/** Стиль листа фигуры (nodePaper); класс `is-sized` снимает max-width класса формы (styles/modemap-paper.css). */
export function sizeStyle(d: Pick<ModeNodeData, 'size'> | undefined): CSSProperties {
  const s = nodeSize(d);
  return s ? { width: s.w, minHeight: s.h } : {};
}

/**
 * Ручка ресайза (@xyflow NodeResizer) кладёт размер в node.width/height — тогда обёртка узла
 * фиксирована и текст вылез бы за рамку. Переносим его в data.size и снимаем width/height:
 * узел снова меряется по листу, а лист растёт под текст.
 */
export function foldResized(nodes: FlowNode[], ids: readonly string[]): FlowNode[] {
  if (!ids.length) return nodes;
  return nodes.map(n => {
    if (!ids.includes(n.id) || n.width == null || n.height == null) return n;
    const { width, height, ...rest } = n;
    return { ...rest, data: { ...n.data, size: { w: clampSide(width, SIZE_MIN.w), h: clampSide(height, SIZE_MIN.h) } } };
  });
}
