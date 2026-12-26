import type { SheetBlock, SheetCell } from '../types';
import { FAINT, HINT_INK, INK, M, WHITE, lineH } from './theme';
import type { Pen } from './pen';

const HEAD = { size: 12, face: 'serif' } as const;
const HINT = { size: 9, color: HINT_INK } as const;
const LABEL = { size: 10.5, face: 'medium' } as const;
const CELL = { size: 9.6, color: INK } as const;
const PAD = 2.3;
const BOX = 3.6;
const MIN_BLANK = 12;

type Grid = Extract<SheetBlock, { kind: 'grid' }>;

/** Таблица на всю ширину: шапка между чёрными линиями, строки делят остаток страницы поровну. */
export function drawGrid(pen: Pen, g: Grid) {
  // Подпись дня не рвётся посреди слова: колонка — по самой длинной.
  const labelW = g.labels ? Math.max(...g.labels.map((l) => pen.width(l, LABEL))) + PAD + 0.5 : 0;
  const total = g.columns.reduce((s, c) => s + (c.w ?? 1), 0);
  let x = M + labelW;
  const cols = g.columns.map((c) => {
    const w = ((pen.inner - labelW) * (c.w ?? 1)) / total;
    const col = { ...c, x, w, tx: x === M ? M : x + PAD };
    x += w;
    return col;
  });
  const count = Math.max(1, g.rows ?? 0, g.labels?.length ?? 0, g.cells?.length ?? 0);
  const source = Array.from({ length: count }, (_, i) => {
    const cells = cols.map((c, k) => measure(pen, g.cells?.[i]?.[k], c.x + c.w - c.tx - PAD));
    const label = g.labels?.[i] ? pen.wrap(g.labels[i], labelW, LABEL) : [];
    return { cells, label };
  });
  const headLines = cols.map((c) => ({ t: pen.wrap(c.title, c.x + c.w - c.tx - 1, HEAD), h: c.hint ? pen.wrap(c.hint, c.x + c.w - c.tx - 1, HINT) : [] }));
  const headH = Math.max(...headLines.map((l) => l.t.length * lineH(HEAD.size) + l.h.length * lineH(HINT.size))) + 2 * PAD;
  // Клетка длиннее страницы режется на несколько строк таблицы, иначе текст уходит за нижний край.
  const max = Math.floor((pen.bottom - M - 7 - headH - 2 * PAD) / lineH(CELL.size));
  const rows = source.flatMap(({ cells, label }) => Array.from({ length: Math.max(1, ...cells.map((c) => Math.ceil(c.lines.length / max))) }, (_, p) => {
    const part = cells.map((c) => ({ cell: p ? undefined : c.cell, lines: c.lines.slice(p * max, (p + 1) * max) }));
    const name = p ? [] : label;
    return { cells: part, label: name, need: Math.max(name.length * lineH(LABEL.size), ...part.map((c) => c.lines.length * lineH(CELL.size))) + 2 * PAD };
  }));
  const filled = Boolean(g.cells?.some((r) => r.some((c) => c.text)));

  let i = 0;
  if (headH + rows[0].need > pen.left) pen.nextPage();
  while (i < rows.length) {
    const top = pen.y;
    pen.rule(top);
    cols.forEach((c, k) => pen.lines(headLines[k].h, c.tx, pen.lines(headLines[k].t, c.tx, top + PAD - 0.4, HEAD), HINT));
    pen.y += headH;
    pen.rule(pen.y);
    const min = (n: number) => (filled ? rows[n].need : Math.max(g.blankH ?? MIN_BLANK, rows[n].need));
    let end = i;
    let sum = 0;
    while (end < rows.length && (end === i || sum + min(end) <= pen.left)) sum += min(end++);
    const extra = Math.max(0, (pen.left - sum) / (end - i));
    const even = g.blankH ? 0 : filled ? Math.min(extra, 6) : extra;
    for (; i < end; i++) {
      const y = pen.y + PAD;
      if (rows[i].label.length) pen.lines(rows[i].label, M, y, LABEL);
      cols.forEach((c, k) => drawCell(pen, rows[i].cells[k], c.tx, y));
      pen.y += min(i) + even;
      if (i < end - 1) pen.line(M, pen.y, pen.right, pen.y);
    }
    cols.forEach((c) => { if (c.x > M) pen.line(c.x, top, c.x, pen.y); });
    pen.rule(pen.y);
    if (i < rows.length) pen.nextPage();
  }
}

interface MeasuredCell { cell?: SheetCell; lines: string[] }

function measure(pen: Pen, cell: SheetCell | undefined, w: number): MeasuredCell {
  return { cell, lines: cell?.text ? pen.wrap(cell.text, w - (cell.check ? BOX + 2 : 0), CELL) : [] };
}

function drawCell(pen: Pen, { cell, lines }: MeasuredCell, x: number, y: number) {
  if (cell?.check) {
    pen.doc.setFillColor(WHITE[0], WHITE[1], WHITE[2]);
    pen.doc.setDrawColor(FAINT[0], FAINT[1], FAINT[2]);
    pen.doc.setLineWidth(0.3);
    pen.doc.roundedRect(x, y + 0.2, BOX, BOX, 0.7, 0.7, 'FD');
    if (cell.checked) {
      pen.line(x + 0.8, y + 2.1, x + 1.6, y + 3, INK, 0.5);
      pen.line(x + 1.6, y + 3, x + 2.9, y + 1.1, INK, 0.5);
    }
  }
  pen.lines(lines, x + (cell?.check ? BOX + 2 : 0), y, CELL);
}
