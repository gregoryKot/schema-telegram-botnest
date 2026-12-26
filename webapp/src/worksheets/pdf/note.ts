import type { SheetBlock } from '../types';
import { ACCENT, M, SOFT } from './theme';
import type { Pen } from './pen';

const TEXT = { size: 10, color: SOFT } as const;
const LEAD_STYLE = { size: 10, face: 'bold', color: ACCENT } as const;

/** «Как заполнять» — короткий абзац перед полем. */
export function drawNote(pen: Pen, { lead, text }: Extract<SheetBlock, { kind: 'note' }>) {
  if (lead) pen.y = pen.lines([lead], M, pen.y, LEAD_STYLE);
  pen.y = pen.lines(pen.wrap(text, pen.inner, TEXT), M, pen.y, TEXT) + 3;
}
