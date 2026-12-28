// Знак продукта на листе: дуга-ладони и круг из общей геометрии (brandMark.ts), без плитки —
// бумага и так белая.
import type { jsPDF } from 'jspdf';
import { ARC, CORE } from '../../../../shared/src/share/kit/brandMark';
import { ACCENT, CORAL } from './theme';

/** Знак шириной size мм с левым верхним углом в (x, y). */
export function drawMark(doc: jsPDF, x: number, y: number, size: number) {
  const k = size / (2 * ARC.r + ARC.width);
  const cx = x + size / 2;
  const cy = y + size / 2;
  const steps = 48;
  const at = (i: number) => {
    const a = ((ARC.from + ((ARC.to - ARC.from) * i) / steps) * Math.PI) / 180;
    return [cx + ARC.r * k * Math.cos(a), cy + ARC.r * k * Math.sin(a)] as const;
  };
  const arc = Array.from({ length: steps + 1 }, (_, i) => at(i));
  doc.setDrawColor(ACCENT[0], ACCENT[1], ACCENT[2]);
  doc.setLineWidth(ARC.width * k);
  doc.setLineCap('round');
  doc.setLineJoin('round');
  doc.lines(arc.slice(1).map((p, i) => [p[0] - arc[i][0], p[1] - arc[i][1]]), arc[0][0], arc[0][1], [1, 1], 'S');
  doc.setLineCap('butt');
  doc.setLineJoin('miter');
  doc.setFillColor(CORAL[0], CORAL[1], CORAL[2]);
  doc.circle(cx + (CORE.cx - ARC.cx) * k, cy + (CORE.cy - ARC.cy) * k, CORE.r * k, 'F');
}
