import type { SheetBlock } from '../types';
import { ANSWER, FAINT, M, lineH } from './theme';
import type { Pen } from './pen';

const STEP = 9;
const LEAD_STYLE = { size: 15, face: 'serif' } as const;
/** Воздух между обращением, текстом и чёрной линией снизу, мм. */
const GAP = 3;

/** Письмо: пустой лист — линейки до низа, написанное — текстом с переходом на следующую страницу. */
export function drawLines(pen: Pen, { lead, text }: Extract<SheetBlock, { kind: 'lines' }>) {
  if (pen.left < 4 * STEP) pen.nextPage();
  pen.rule(pen.y);
  pen.y += 3;
  if (lead) pen.y = pen.lines([lead], M, pen.y + 1, LEAD_STYLE) + 1;
  if (!text?.trim()) {
    // Шаг подгоняется, чтобы последняя строка до чёрной линии была не ниже остальных.
    const count = Math.floor(pen.left / STEP);
    const step = pen.left / count;
    for (let n = 1; n < count; n++) pen.line(M, pen.y + n * step, pen.right, pen.y + n * step, FAINT, 0.2);
    pen.y = pen.bottom;
    pen.rule(pen.y);
    return;
  }
  if (lead) pen.y += GAP;
  const close = () => { pen.y += GAP; pen.rule(pen.y); };
  for (const l of pen.wrap(text, pen.inner, ANSWER)) {
    if (pen.left < lineH(ANSWER.size) + GAP) { close(); pen.nextPage(); pen.rule(pen.y); pen.y += GAP; }
    pen.y = pen.lines([l], M, pen.y, ANSWER);
  }
  close();
}
