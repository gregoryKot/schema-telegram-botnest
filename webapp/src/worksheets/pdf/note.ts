import type { SheetBlock } from '../types';
import { ACCENT, M, SOFT } from './theme';
import type { Pen } from './pen';

const TEXT = { size: 10, color: SOFT } as const;
const LEAD_STYLE = { size: 10, face: 'bold', color: ACCENT } as const;

const HEADING = { size: 15, face: 'serif' } as const;
/** Меньше места внизу — раздел начинается с новой страницы, иначе заголовок остался бы один. */
const HEADING_MIN = 34;

export function drawHeading(pen: Pen, text: string) {
  pen.y += 5;
  if (pen.left < HEADING_MIN) pen.nextPage();
  pen.y = pen.lines([text], M, pen.y, HEADING) + 2;
}

/** «Как заполнять» — короткий абзац перед полем. */
export function drawNote(pen: Pen, { lead, text }: Extract<SheetBlock, { kind: 'note' }>) {
  if (lead) pen.y = pen.lines([lead], M, pen.y, LEAD_STYLE);
  pen.y = pen.lines(pen.wrap(text, pen.inner, TEXT), M, pen.y, TEXT) + 3;
}
