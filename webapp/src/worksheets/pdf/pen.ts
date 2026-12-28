import type { jsPDF } from 'jspdf';
import { FONT, INK, M, BOTTOM, FOOT, LINE, PT, FAINT, HINT_INK, SOFT, ACCENT, lineH, type Face, type Rgb } from './theme';
import { cleanText, wrapText } from './wrap';
import { drawMark } from './mark';
import type { Sheet } from '../types';

/** Ширина знака в подвале, мм. */
const MARK = 3.6;

export interface TextStyle { size: number; face?: Face; color?: Rgb; space?: number }

/** Перо листа: где стоим по вертикали, как писать текст и линию, как начать новую страницу. */
export class Pen {
  y = 0;
  readonly w: number;
  readonly h: number;
  readonly doc: jsPDF;
  private readonly sheet: Sheet;
  constructor(doc: jsPDF, sheet: Sheet) {
    this.doc = doc;
    this.sheet = sheet;
    this.w = doc.internal.pageSize.getWidth();
    this.h = doc.internal.pageSize.getHeight();
  }
  get right() { return this.w - M; }
  get inner() { return this.w - 2 * M; }
  get bottom() { return this.h - BOTTOM; }
  get left() { return this.bottom - this.y; }

  private use({ size, face = 'text', color = INK }: TextStyle) {
    const style = face === 'medium' ? 'medium' : face === 'bold' ? 'bold' : 'normal';
    this.doc.setFont(face === 'serif' ? FONT.serif : FONT.text, style);
    this.doc.setFontSize(size);
    this.doc.setTextColor(color[0], color[1], color[2]);
  }
  width(text: string, style: TextStyle) {
    this.use(style);
    return this.doc.getTextWidth(cleanText(text)) + (style.space ?? 0) * text.length;
  }
  wrap(text: string, width: number, style: TextStyle) {
    this.use(style);
    return wrapText(text, width, (s) => this.doc.getTextWidth(s));
  }
  /** Одна строка; y — базовая линия. */
  text(text: string, x: number, y: number, style: TextStyle, align: 'left' | 'center' | 'right' = 'left') {
    this.use(style);
    this.doc.text(cleanText(text), x, y, { align, charSpace: style.space ?? 0 });
  }
  /** Готовые строки сверху вниз; top — верх первой строки. Возвращает низ последней. */
  lines(lines: string[], x: number, top: number, style: TextStyle) {
    lines.forEach((l, i) => { if (l) this.text(l, x, top + style.size * PT + i * lineH(style.size), style); });
    return top + lines.length * lineH(style.size);
  }
  line(x1: number, y1: number, x2: number, y2: number, color: Rgb = LINE, width = 0.35) {
    this.doc.setDrawColor(color[0], color[1], color[2]);
    this.doc.setLineWidth(width);
    this.doc.line(x1, y1, x2, y2);
  }
  rule(y: number) { this.line(M, y, this.right, y, INK, 0.45); }

  /** Продолжение: короткая шапка с названием, чтобы разлетевшиеся листы не перепутались. */
  nextPage() {
    this.doc.addPage();
    this.text(this.sheet.title, M, M + 3, { size: 12, face: 'serif' });
    this.text('продолжение', this.right, M + 3, { size: 9, color: HINT_INK }, 'right');
    this.y = M + 7;
  }
  footers() {
    const total = this.doc.getNumberOfPages();
    for (let p = 1; p <= total; p++) {
      this.doc.setPage(p);
      const y = this.h - FOOT;
      const name = 'Всё по схеме';
      const x = M + MARK + 1.6;
      drawMark(this.doc, M, y - MARK + 0.7, MARK);
      this.text(name, x, y, { size: 8, face: 'bold' });
      this.text('· schemehappens.ru', x + this.width(name, { size: 8, face: 'bold' }) + 0.8, y, { size: 8, color: SOFT });
      this.text(`${p} из ${total}`, this.right, y, { size: 8, color: SOFT }, 'right');
    }
  }
  eyebrow(text: string, y: number) { this.text(text.toUpperCase(), M, y, { size: 8, face: 'bold', color: ACCENT, space: 0.36 }); }
}
