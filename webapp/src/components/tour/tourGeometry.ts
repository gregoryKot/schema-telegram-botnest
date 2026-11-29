// Геометрия подсказки первого входа: вырез вокруг элемента и место подписи рядом с ним.
export interface Box { top: number; left: number; width: number; height: number }

const PAD = 6;
const GAP = 12;
const MARGIN = 16;
const MAX_WIDTH = 360;

/** Вырез — прямоугольник элемента с полем, не выходящий за экран. */
export function holeBox(r: Box, vw: number, vh: number, pad = PAD): Box {
  const top = Math.max(0, r.top - pad);
  const left = Math.max(0, r.left - pad);
  const bottom = Math.min(vh, r.top + r.height + pad);
  const right = Math.min(vw, r.left + r.width + pad);
  return { top, left, width: Math.max(0, right - left), height: Math.max(0, bottom - top) };
}

export interface CaptionPlace { top: number; left: number; width: number; side: 'below' | 'above' | 'over' }

/** Подпись — под вырезом, если влезает; иначе над ним; высокий элемент — поверх его низа. */
export function captionPlace(hole: Box, vw: number, vh: number, capH: number): CaptionPlace {
  const width = Math.min(vw - 2 * MARGIN, MAX_WIDTH);
  const centered = hole.left + hole.width / 2 - width / 2;
  const left = Math.min(Math.max(centered, MARGIN), vw - MARGIN - width);
  const below = hole.top + hole.height + GAP;
  if (below + capH <= vh - MARGIN) return { top: below, left, width, side: 'below' };
  const above = hole.top - GAP - capH;
  if (above >= MARGIN) return { top: above, left, width, side: 'above' };
  return { top: Math.max(MARGIN, vh - MARGIN - capH), left, width, side: 'over' };
}
