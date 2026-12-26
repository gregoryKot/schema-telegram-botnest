import type { SheetBlock, SheetRow } from '../types';
import { ACCENT, FAINT, INK, M, lineH } from './theme';
import type { Pen } from './pen';

const NUM = { size: 13, face: 'serif', color: ACCENT } as const;
const Q = { size: 11, face: 'medium' } as const;
const HINT = { size: 9.2, color: FAINT } as const;
const A = { size: 10.5, color: INK } as const;
const PAD = 3.4;
const Q_X = M + 9;
/** Меньше от руки не заполнить: две-три строки письма. */
const MIN_BLANK = 18;
/** Ответ длиннее стольких строк начинается на этой же странице и продолжается на следующей. */
const LONG = 14;

/** Вопросы слева, место для ответа справа. Пустые строки делят остаток страницы поровну, как в бумажном бланке. */
export function drawRows(pen: Pen, { rows, plain = false, blankH }: Extract<SheetBlock, { kind: 'rows' }>) {
  const filled = rows.some((r) => r.answer !== undefined);
  const qx = plain ? M : Q_X;
  // Бланк не влез на страницу из-за подсказок в три строки — колонка вопросов шире, строки ниже.
  const fit = (part: number) => { const at = M + pen.inner * part; return { split: at, measured: rows.map((r) => measure(pen, r, at, qx)) }; };
  let { split, measured } = fit(0.353);
  if (!filled && measured.reduce((s, m) => s + Math.max(blankH ?? MIN_BLANK, m.need), 0) > pen.left) ({ split, measured } = fit(0.44));
  let i = 0;
  while (i < rows.length) {
    const min = (n: number) => (filled ? measured[n].need : Math.max(blankH ?? MIN_BLANK, measured[n].need));
    let end = i;
    let sum = 0;
    while (end < rows.length && sum + min(end) <= pen.left) sum += min(end++);
    if (end === i) { drawLong(pen, rows[i], measured[i], i, split, qx); i++; if (i < rows.length && pen.left < 30) pen.nextPage(); continue; }
    const even = filled || blankH ? 0 : (pen.left - sum) / (end - i);
    const top = pen.y;
    pen.rule(top);
    for (; i < end; i++) {
      const h = min(i) + even;
      drawRow(pen, rows[i], measured[i], i, split, qx, measured[i].answer);
      pen.y += h;
      if (i < end - 1) pen.line(M, pen.y, pen.right, pen.y);
    }
    pen.line(split, top, split, pen.y);
    pen.rule(pen.y);
    if (i < rows.length && !(measured[i].answer.length > LONG && pen.left > 60)) pen.nextPage();
  }
}

interface Measured { title: string[]; hint: string[]; answer: string[]; need: number }

function measure(pen: Pen, r: SheetRow, split: number, qx: number): Measured {
  const w = split - qx - 4;
  const title = pen.wrap(r.title, w, Q);
  const hint = r.hint ? pen.wrap(r.hint, w, HINT) : [];
  const answer = r.answer?.trim() ? pen.wrap(r.answer, pen.right - split - 6, A) : [];
  const q = title.length * lineH(Q.size) + hint.length * lineH(HINT.size) + (hint.length ? 0.6 : 0);
  return { title, hint, answer, need: Math.max(q, answer.length * lineH(A.size)) + 2 * PAD };
}

function drawRow(pen: Pen, r: SheetRow, m: Measured, n: number, split: number, qx: number, answer: string[]) {
  const top = pen.y + PAD;
  if (qx > M) pen.lines([String(n + 1)], M, top - 0.4, NUM);
  const under = pen.lines(m.title, qx, top, Q);
  if (m.hint.length) pen.lines(m.hint, qx, under + 0.6, HINT);
  if (r.answer !== undefined && !answer.length) pen.lines(['—'], split + 5, top, { ...A, color: FAINT });
  pen.lines(answer, split + 5, top, A);
}

/** Ответ длиннее страницы: режется по строкам, вопрос повторяется на каждой. */
function drawLong(pen: Pen, r: SheetRow, m: Measured, n: number, split: number, qx: number) {
  let rest = m.answer;
  if (pen.left < 60) pen.nextPage();
  while (rest.length) {
    const fit = Math.max(1, Math.floor((pen.left - 2 * PAD) / lineH(A.size)));
    const part = rest.slice(0, fit);
    rest = rest.slice(fit);
    const top = pen.y;
    pen.rule(top);
    drawRow(pen, r, m, n, split, qx, part);
    const q = m.title.length * lineH(Q.size) + m.hint.length * lineH(HINT.size) + 0.6;
    pen.y += Math.max(q, part.length * lineH(A.size)) + 2 * PAD;
    pen.line(split, top, split, pen.y);
    pen.rule(pen.y);
    if (rest.length) pen.nextPage();
  }
}
