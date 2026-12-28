import type { SheetBlock, SheetCell } from '../types';
import { ANSWER, FAINT, HINT_INK, INK, LONG, LONG_MIN, M, WHITE, lineH } from './theme';
import type { Pen, TextStyle } from './pen';

const HEAD = { size: 12, face: 'serif' } as const;
const HINT = { size: 9, color: HINT_INK } as const;
const LABEL = { size: 10.5, face: 'medium' } as const;
/** Печатный текст таблицы с квадратиками: мельче ответа, иначе девять примет не влезут на лист. */
const PRINTED = { size: 9.6, color: INK } as const;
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
  const cellStyle = g.cells?.some((r) => r.some((c) => c.check)) ? PRINTED : ANSWER;
  const source = Array.from({ length: count }, (_, i) => {
    const cells = cols.map((c, k) => measure(pen, g.cells?.[i]?.[k], c.x + c.w - c.tx - PAD, cellStyle));
    const label = g.labels?.[i] ? pen.wrap(g.labels[i], labelW, LABEL) : [];
    return { cells, label };
  });
  const headLines = cols.map((c) => ({ t: pen.wrap(c.title, c.x + c.w - c.tx - 1, HEAD), h: c.hint ? pen.wrap(c.hint, c.x + c.w - c.tx - 1, HINT) : [] }));
  const headH = Math.max(...headLines.map((l) => l.t.length * lineH(HEAD.size) + l.h.length * lineH(HINT.size))) + 2 * PAD;
  const lineOf = lineH(cellStyle.size);
  const row = (cells: MeasuredCell[], label: string[]): Row => ({
    cells, label, need: Math.max(label.length * lineH(LABEL.size), ...cells.map((c) => c.lines.length * lineOf)) + 2 * PAD,
  });
  const rows = source.map((r) => row(r.cells, r.label));
  const isLong = (r: Row) => r.cells.some((c) => c.lines.length > LONG);
  /** Длинная строка не ждёт новой страницы: сколько влезло — здесь, остальное следующей строкой. */
  const splitTo = (n: number, room: number) => {
    const fit = Math.max(1, Math.floor((room - 2 * PAD) / lineOf));
    const { cells, label } = rows[n];
    rows.splice(n, 1, row(cells.map((c) => ({ ...c, lines: c.lines.slice(0, fit) })), label), row(cells.map((c) => ({ lines: c.lines.slice(fit) })), []));
  };
  const filled = Boolean(g.cells?.some((r) => r.some((c) => c.text)));

  let i = 0;
  if (headH + (isLong(rows[0]) ? LONG_MIN : rows[0].need) > pen.left) pen.nextPage();
  while (i < rows.length) {
    const top = pen.y;
    pen.rule(top);
    cols.forEach((c, k) => pen.lines(headLines[k].h, c.tx, pen.lines(headLines[k].t, c.tx, top + PAD - 0.4, HEAD), HINT));
    pen.y += headH;
    pen.rule(pen.y);
    const min = (n: number) => (filled ? rows[n].need : Math.max(g.blankH ?? MIN_BLANK, rows[n].need));
    let end = i;
    let sum = 0;
    while (end < rows.length) {
      const room = pen.left - sum;
      if (min(end) > room && isLong(rows[end]) && room >= LONG_MIN) splitTo(end, room);
      if (end > i && min(end) > room) break;
      sum += min(end++);
    }
    const extra = Math.max(0, (pen.left - sum) / (end - i));
    const even = g.blankH ? 0 : filled ? Math.min(extra, 6) : extra;
    for (; i < end; i++) {
      const y = pen.y + PAD;
      if (rows[i].label.length) pen.lines(rows[i].label, M, y, LABEL);
      cols.forEach((c, k) => drawCell(pen, rows[i].cells[k], c.tx, y, cellStyle));
      pen.y += min(i) + even;
      if (i < end - 1) pen.line(M, pen.y, pen.right, pen.y);
    }
    cols.forEach((c) => { if (c.x > M) pen.line(c.x, top, c.x, pen.y); });
    pen.rule(pen.y);
    if (i < rows.length) pen.nextPage();
  }
}

interface MeasuredCell { cell?: SheetCell; lines: string[] }
interface Row { cells: MeasuredCell[]; label: string[]; need: number }

function measure(pen: Pen, cell: SheetCell | undefined, w: number, style: TextStyle): MeasuredCell {
  return { cell, lines: cell?.text ? pen.wrap(cell.text, w - (cell.check ? BOX + 2 : 0), style) : [] };
}

function drawCell(pen: Pen, { cell, lines }: MeasuredCell, x: number, y: number, style: TextStyle) {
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
  pen.lines(lines, x + (cell?.check ? BOX + 2 : 0), y, style);
}
