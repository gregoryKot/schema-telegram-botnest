import type { SheetBlock } from '../types';
import { FAINT, INK, M, lineH } from './theme';
import type { Pen } from './pen';

const STEP = 9;
const LEAD_STYLE = { size: 15, face: 'serif' } as const;
const TEXT = { size: 11.5, color: INK } as const;

/** Письмо: пустой лист — линейки до низа, написанное — текстом с переходом на следующую страницу. */
export function drawLines(pen: Pen, { lead, text }: Extract<SheetBlock, { kind: 'lines' }>) {
  if (pen.left < 4 * STEP) pen.nextPage();
  pen.rule(pen.y);
  pen.y += 3;
  if (lead) pen.y = pen.lines([lead], M, pen.y + 1, LEAD_STYLE) + 1;
  if (!text?.trim()) {
    for (let y = pen.y + STEP; y < pen.bottom - 1; y += STEP) pen.line(M, y, pen.right, y, FAINT, 0.2);
    pen.y = pen.bottom;
    pen.rule(pen.y);
    return;
  }
  for (const l of pen.wrap(text, pen.inner, TEXT)) {
    if (pen.left < lineH(TEXT.size)) { pen.nextPage(); pen.rule(pen.y); pen.y += 3; }
    pen.y = pen.lines([l], M, pen.y, TEXT);
  }
}
