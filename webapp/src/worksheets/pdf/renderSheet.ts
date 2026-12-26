import { jsPDF } from 'jspdf';
import type { Sheet, SheetBlock } from '../types';
import { FONT, FAINT, M, SOFT } from './theme';
import { Pen } from './pen';
import { drawRows } from './rows';
import { drawGrid } from './grid';
import { drawLines } from './ruled';
import { drawWheel } from './wheel';
import { drawNote } from './note';

/** Шрифты листа в base64 — кто их достал (сеть или диск в тестах), решает вызывающий. */
export interface SheetFonts { serif: string; text: string; medium: string; bold: string }

function addFonts(doc: jsPDF, f: SheetFonts) {
  const add = (file: string, data: string, family: string, style: string) => {
    doc.addFileToVFS(file, data);
    doc.addFont(file, family, style, undefined, 'Identity-H');
  };
  add('literata.ttf', f.serif, FONT.serif, 'normal');
  add('manrope.ttf', f.text, FONT.text, 'normal');
  add('manrope-medium.ttf', f.medium, FONT.text, 'medium');
  add('manrope-bold.ttf', f.bold, FONT.text, 'bold');
}

const META = { size: 11, color: SOFT } as const;

/** Поля справа: линия под дату от руки либо дата записи. Возвращает левый край. */
function drawDate(pen: Pen, date: Sheet['date'], y: number): number {
  const slot = (label: string, end: number, line: number) => {
    pen.line(end - line, y + 1.8, end, y + 1.8, FAINT, 0.35);
    const x = end - line - 2.2;
    pen.text(label, x, y, META, 'right');
    return x - pen.width(label, META);
  };
  if (date.kind === 'week') return slot('Неделя с', slot('по', pen.right, 34) - 6, 34);
  if (date.value) { pen.text(date.value, pen.right, y, META, 'right'); return pen.right - pen.width(date.value, META); }
  return slot('Дата', pen.right, 34);
}

function drawHead(pen: Pen, sheet: Sheet) {
  pen.eyebrow(sheet.eyebrow, M + 1);
  const title = { size: 28, face: 'serif' } as const;
  const dateX = drawDate(pen, sheet.date, M + 11);
  const lines = pen.wrap(sheet.title, dateX - M - 6, title);
  lines.forEach((l, i) => pen.text(l, M, M + 12.5 + i * 11.5, title));
  const lede = { size: 11, color: SOFT } as const;
  const top = M + 12.5 + (lines.length - 1) * 11.5 + 4.2;
  pen.y = pen.lines(pen.wrap(sheet.lede, pen.inner, lede), M, top, lede) + 3.4;
}

/** Блок, который занимает остаток страницы; короткие (note) стоят по высоте текста. */
function drawBlock(pen: Pen, block: SheetBlock) {
  switch (block.kind) {
    case 'rows': return drawRows(pen, block);
    case 'grid': return drawGrid(pen, block);
    case 'lines': return drawLines(pen, block);
    case 'wheel': return drawWheel(pen, block);
    case 'note': return drawNote(pen, block);
  }
}

export function renderSheet(sheet: Sheet, fonts: SheetFonts): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: sheet.landscape ? 'landscape' : 'portrait', compress: true });
  addFonts(doc, fonts);
  doc.setProperties({ title: sheet.title, author: 'Всё по схеме · schemehappens.ru' });
  doc.setLanguage('ru');
  const pen = new Pen(doc, sheet);
  pen.paper();
  drawHead(pen, sheet);
  sheet.blocks.forEach((b) => drawBlock(pen, b));
  pen.footers();
  return doc;
}

