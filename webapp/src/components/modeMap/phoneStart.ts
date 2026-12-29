import { fitZoom } from './viewerFit';

/** Открытие на телефоне терапевта: обычная подпись (13,5px, nodeStyle.ts) на экране не мельче 12px. */
export const PHONE_OPEN_ZOOM = 12 / 13.5;
const PHONE_EDGE = 16;

interface Box { x: number; y: number; width: number; height: number }

export const leftmost = <T extends { position: { x: number } }>(nodes: readonly T[]) =>
  nodes.reduce((a, b) => (b.position.x < a.position.x ? b : a));

/** 'all' — карта целиком читаема; иначе левая фигура у левого края, по высоте в середине. */
export function phoneStartView(pane: { w: number; h: number }, bounds: { w: number; h: number }, first: Box | undefined): 'all' | { x: number; y: number; zoom: number } {
  const zoom = PHONE_OPEN_ZOOM;
  if (!first || bounds.w <= 0 || fitZoom(pane, bounds) >= zoom) return 'all';
  return { x: PHONE_EDGE - first.x * zoom, y: pane.h / 2 - (first.y + first.height / 2) * zoom, zoom };
}
