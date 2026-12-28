import type { SheetBlock, WheelSector } from '../types';
import { FAINT, HINT_INK, INK, M, WHITE, lineH, type Rgb } from './theme';
import type { Pen } from './pen';

const RINGS = 10;
const R = 37;
const NUM = { size: 15, face: 'serif' } as const;
const TITLE = { size: 11, face: 'medium' } as const;
const HINT = { size: 9, color: HINT_INK } as const;

type Point = [number, number];
/** Точка на луче: угол по часовой от верха. */
const at = (cx: number, cy: number, r: number, a: number): Point => [cx + r * Math.sin(a), cy - r * Math.cos(a)];

/** Сектор от центра до кольца value — ломаной: дуги в jsPDF нет, шаг в 3° глазу не виден. */
export function sectorPoints(cx: number, cy: number, r: number, from: number, to: number): Point[] {
  const steps = Math.max(2, Math.ceil((to - from) / (Math.PI / 60)));
  return [[cx, cy], ...Array.from({ length: steps + 1 }, (_, i) => at(cx, cy, r, from + ((to - from) * i) / steps))];
}

function fill(pen: Pen, pts: Point[], color: Rgb) {
  pen.doc.setFillColor(color[0], color[1], color[2]);
  const rel = pts.slice(1).map((p, i) => [p[0] - pts[i][0], p[1] - pts[i][1]]);
  pen.doc.lines(rel, pts[0][0], pts[0][1], [1, 1], 'F', true);
}

function circle(pen: Pen, cx: number, cy: number, r: number, color: Rgb, width: number, style: 'S' | 'FD' = 'S') {
  pen.doc.setFillColor(WHITE[0], WHITE[1], WHITE[2]);
  pen.doc.setDrawColor(color[0], color[1], color[2]);
  pen.doc.setLineWidth(width);
  pen.doc.circle(cx, cy, r, style);
}

function drawDisc(pen: Pen, sectors: WheelSector[], cx: number, cy: number) {
  const step = (2 * Math.PI) / sectors.length;
  circle(pen, cx, cy, R, INK, 0.35, 'FD');
  sectors.forEach((s, i) => { if (s.value) fill(pen, sectorPoints(cx, cy, (R * s.value) / RINGS, i * step, (i + 1) * step), s.color); });
  for (let n = 1; n < RINGS; n++) circle(pen, cx, cy, (R * n) / RINGS, n === 5 ? HINT_INK : FAINT, n === 5 ? 0.35 : 0.2);
  circle(pen, cx, cy, R, INK, 0.35);
  sectors.forEach((s, i) => {
    const edge = at(cx, cy, R, i * step);
    pen.line(cx, cy, edge[0], edge[1], INK, 0.25);
    const [x, y] = at(cx, cy, R + 7, (i + 0.5) * step);
    pen.text(String(i + 1), x, y + 0.6, { size: 11, face: 'serif' }, 'center');
    pen.line(x - 2.6, y + 2.2, x + 2.6, y + 2.2, s.color, 0.8);
  });
  pen.text('10', cx + 0.8, cy - R + 3, { size: 7.5, color: HINT_INK });
  pen.text('5', cx + 0.8, cy - R / 2 + 3, { size: 7.5, color: HINT_INK });
}

/** Колесо и под ним таблица: цветная метка, номер, потребность с вопросом, поле для балла. */
export function drawWheel(pen: Pen, { sectors }: Extract<SheetBlock, { kind: 'wheel' }>) {
  pen.line(M, pen.y, pen.right, pen.y);
  const cy = pen.y + R + 14;
  drawDisc(pen, sectors, pen.w / 2, cy);
  pen.y = cy + R + 13;
  const boxW = 24;
  const w = pen.inner - 16 - boxW - 8;
  const h = Math.min(24, pen.left / sectors.length);
  sectors.forEach((s, i) => {
    pen.line(M, pen.y, pen.right, pen.y);
    const title = pen.wrap(s.title, w, TITLE);
    const hint = pen.wrap(s.hint, w, HINT);
    const th = title.length * lineH(TITLE.size) + hint.length * lineH(HINT.size);
    const mid = pen.y + h / 2;
    pen.doc.setFillColor(s.color[0], s.color[1], s.color[2]);
    pen.doc.roundedRect(M, mid - 4, 2.6, 8, 1.3, 1.3, 'F');
    pen.text(String(i + 1), M + 5, mid + 2.2, NUM);
    pen.lines(hint, M + 16, pen.lines(title, M + 16, mid - th / 2 - 0.4, TITLE), HINT);
    pen.doc.setFillColor(WHITE[0], WHITE[1], WHITE[2]);
    pen.doc.setDrawColor(FAINT[0], FAINT[1], FAINT[2]);
    pen.doc.setLineWidth(0.3);
    pen.doc.roundedRect(pen.right - boxW, mid - 4, boxW, 8, 1.6, 1.6, 'FD');
    if (s.value !== undefined) pen.text(String(s.value), pen.right - boxW / 2, mid + 1.6, { size: 12, face: 'bold' }, 'center');
    pen.y += h;
  });
  pen.line(M, pen.y, pen.right, pen.y);
}
