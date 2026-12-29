import { jsPDF } from 'jspdf';
import type { Sheet, SheetBlock } from '../types';
import { FONT, FAINT, INK, M, SOFT, lineH } from './theme';
import { Pen } from './pen';
import { drawRows } from './rows';
import { drawGrid } from './grid';
import { drawLines } from './ruled';
import { drawWheel } from './wheel';
import { drawHeading, drawNote } from './note';

/** Шрифты листа в base64 — кто их достал (сеть или диск в тестах), решает вызывающий. */
export interface SheetFonts { serif: string; text: string; medium: string; bold: string }

function addFonts(doc: jsPDF, f: SheetFonts) {
  const add = (file: string, data: string, family: string, style: string) => {
    doc.addFileToVFS(file, data);
    doc.addFont(file, family, style, undefined, 'Identity-H');
  };
  add('geologica.ttf', f.serif, FONT.serif, 'normal');
  add('onest.ttf', f.text, FONT.text, 'normal');
  add('onest-medium.ttf', f.medium, FONT.text, 'medium');
  add('onest-bold.ttf', f.bold, FONT.text, 'bold');
}

/** Место под «Дата» и линию рядом с названием; у недели полей два. */
const DATE_W = { day: 55, week: 110 } as const;
const META = { size: 11, color: SOFT } as const;

/** Поля справа: линия под дату от руки либо дата записи. */
function drawDate(pen: Pen, date: Sheet['date'], y: number): void {
  const slot = (label: string, end: number, line: number) => {
    pen.line(end - line, y + 1.8, end, y + 1.8, FAINT, 0.35);
    const x = end - line - 2.2;
    pen.text(label, x, y, META, 'right');
    return x - pen.width(label, META);
  };
  if (date.kind === 'week') slot('Неделя с', slot('по', pen.right, 34) - 6, 34);
  else if (date.value) pen.text(date.value, pen.right, y, META, 'right');
  else slot('Дата', pen.right, 34);
}

function drawHead(pen: Pen, sheet: Sheet) {
  pen.eyebrow(sheet.eyebrow, M + 1);
  const title = { size: 24, face: 'serif' } as const;
  // Длинное название берёт всю ширину, а дата поднимается к надзаголовку: иначе одно слово повисает второй строкой.
  const oneLine = pen.width(sheet.title, title) <= pen.inner - DATE_W[sheet.date.kind];
  drawDate(pen, sheet.date, oneLine ? M + 10 : M + 1);
  const lines = pen.wrap(sheet.title, pen.inner, title);
  const first = oneLine ? M + 11 : M + 13;
  lines.forEach((l, i) => pen.text(l, M, first + i * 10, title));
  const lede = sheet.task ? { size: 13, color: INK } as const : { size: 11, color: SOFT } as const;
  const top = first + (lines.length - 1) * 10 + (sheet.task ? 5 : 4);
  pen.y = top;
  for (const l of pen.wrap(sheet.lede, pen.inner, lede)) {
    if (pen.left < lineH(lede.size)) pen.nextPage(); // своё задание бывает длиннее страницы
    pen.y = pen.lines([l], M, pen.y, lede);
  }
  pen.y += 3.4;
}

/** Блок, который занимает остаток страницы; короткие (note) стоят по высоте текста. */
function drawBlock(pen: Pen, block: SheetBlock) {
  switch (block.kind) {
    case 'rows': return drawRows(pen, block);
    case 'grid': return drawGrid(pen, block);
    case 'lines': return drawLines(pen, block);
    case 'wheel': return drawWheel(pen, block);
    case 'heading': return drawHeading(pen, block.text);
    case 'note': return drawNote(pen, block);
  }
}

export function renderSheet(sheet: Sheet, fonts: SheetFonts): jsPDF {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: sheet.landscape ? 'landscape' : 'portrait', compress: true });
  addFonts(doc, fonts);
  doc.setProperties({ title: sheet.title, author: 'Всё по схеме · schemehappens.ru' });
  doc.setLanguage('ru');
  const pen = new Pen(doc, sheet);
  drawHead(pen, sheet);
  sheet.blocks.forEach((b) => drawBlock(pen, b));
  pen.footers();
  return doc;
}

