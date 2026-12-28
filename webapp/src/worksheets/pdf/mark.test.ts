import { describe, expect, it } from 'vitest';
import { jsPDF } from 'jspdf';
import { drawMark } from './mark';

describe('знак в подвале', () => {
  it('дуга с толщиной линии и круг не выходят за свою рамку', () => {
    const doc = new jsPDF({ unit: 'mm' });
    const box: number[][] = [];
    let half = 0;
    const spy = Object.assign(Object.create(doc) as jsPDF, {
      setLineWidth: (w: number) => { half = w / 2; },
      lines: (rel: number[][], x: number, y: number) => {
        for (const [dx, dy] of [[0, 0], ...rel]) { x += dx; y += dy; box.push([x - half, y - half, x + half, y + half]); }
      },
      circle: (x: number, y: number, r: number) => { box.push([x - r, y - r, x + r, y + r]); },
    });
    drawMark(spy, 10, 20, 4);
    expect(Math.min(...box.map((b) => b[0]))).toBeCloseTo(10, 1);
    expect(Math.max(...box.map((b) => b[2]))).toBeLessThanOrEqual(14.001);
    expect(Math.min(...box.map((b) => b[1]))).toBeGreaterThanOrEqual(19.999);
    expect(Math.max(...box.map((b) => b[3]))).toBeCloseTo(24, 1);
  });
});
