// Буква клиента из деталей знаков Справочника: палочки 14 со скруглением (Strokes), бусины (Beads),
// дуги (Wheel, Cup); цвета — PAPER, поле 100×100. Чистая модель: рисует ClientLetter.tsx.
import type { PAPER } from './paper';

export type Ink = Exclude<keyof typeof PAPER, 'hollow'>;
export type GlyphPart =
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number; ink: Ink }
  | { kind: 'path'; d: string; ink: Ink }
  | { kind: 'dot'; cx: number; cy: number; r: number; ink: Ink };

const l = (x1: number, y1: number, x2: number, y2: number, ink: Ink): GlyphPart => ({ kind: 'line', x1, y1, x2, y2, ink });
const p = (d: string, ink: Ink): GlyphPart => ({ kind: 'path', d, ink });
const o = (cx: number, cy: number, r: number, ink: Ink): GlyphPart => ({ kind: 'dot', cx, cy, r, ink });

const O = [p('M50 18 A32 32 0 0 0 50 82', 'moss'), p('M50 82 A32 32 0 0 0 50 18', 'clay')];
const C = [p('M76 24 A34 34 0 0 0 18 50', 'slate'), p('M18 50 A34 34 0 0 0 76 76', 'plum')];
const R_BOWL = p('M44 16 H54 A17 17 0 0 1 54 50 H44', 'clay');
const SOFT_BOWL = (x: number) => p(`M${x} 48 H${x + 10} A18 18 0 0 1 ${x + 10} 84 H${x}`, 'clay');

/** Кириллица. */
const CYR: Record<string, GlyphPart[]> = {
  'А': [l(20, 86, 44, 18, 'clay'), l(56, 18, 80, 86, 'brown'), o(50, 62, 9, 'amber')],
  'Б': [l(28, 16, 28, 84, 'moss'), l(44, 16, 76, 16, 'sage'), SOFT_BOWL(44)],
  'В': [l(28, 16, 28, 84, 'slate'), p('M44 16 H56 A16 16 0 0 1 56 48 H44', 'sage'), p('M44 52 H58 A16 16 0 0 1 58 84 H44', 'clay')],
  'Г': [l(30, 16, 30, 84, 'moss'), l(46, 16, 76, 16, 'clay'), o(76, 36, 7, 'amber')],
  'Д': [l(38, 16, 24, 66, 'clay'), l(40, 16, 72, 16, 'sage'), l(74, 16, 74, 66, 'moss'), l(14, 80, 86, 80, 'brown'), o(16, 94, 6, 'amber'), o(84, 94, 6, 'amber')],
  'Е': [l(28, 16, 28, 84, 'moss'), l(46, 17, 76, 14, 'sage'), l(46, 50, 66, 51, 'brown'), l(46, 84, 76, 86, 'clay')],
  'Ё': [l(28, 26, 28, 86, 'moss'), l(46, 27, 76, 25, 'sage'), l(46, 56, 66, 57, 'brown'), l(46, 86, 76, 87, 'clay'), o(46, 8, 6, 'amber'), o(70, 8, 6, 'amber')],
  'Ж': [l(50, 16, 50, 84, 'brown'), l(20, 16, 38, 46, 'clay'), l(38, 54, 20, 84, 'clay'), l(80, 16, 62, 46, 'moss'), l(62, 54, 80, 84, 'moss')],
  'З': [p('M26 24 Q50 4 70 26 Q74 46 50 50', 'slate'), p('M50 50 Q78 54 72 76 Q52 96 26 78', 'clay')],
  'И': [l(24, 16, 24, 84, 'moss'), l(76, 16, 76, 84, 'slate'), l(38, 66, 62, 34, 'clay')],
  'Й': [l(24, 28, 24, 86, 'moss'), l(76, 28, 76, 86, 'slate'), l(38, 72, 62, 44, 'clay'), o(50, 10, 7, 'amber')],
  'К': [l(26, 16, 26, 84, 'moss'), l(48, 46, 76, 16, 'clay'), l(48, 54, 76, 84, 'brown'), o(40, 50, 7, 'amber')],
  'Л': [p('M18 82 Q36 76 38 18', 'clay'), l(52, 16, 76, 16, 'sage'), l(80, 30, 80, 84, 'moss')],
  'М': [l(16, 86, 16, 16, 'moss'), l(84, 16, 84, 86, 'slate'), l(31, 22, 44, 50, 'sage'), l(69, 22, 56, 50, 'sage'), o(50, 63, 9, 'clay')],
  'Н': [l(24, 16, 24, 84, 'moss'), l(76, 16, 76, 84, 'slate'), l(40, 50, 60, 50, 'clay')],
  'О': [...O, o(50, 50, 8, 'amber')],
  'П': [l(28, 14, 72, 14, 'brown'), l(24, 30, 24, 84, 'moss'), l(76, 30, 76, 84, 'clay')],
  'Р': [l(28, 16, 28, 84, 'slate'), R_BOWL],
  'С': C,
  'Т': [l(18, 16, 82, 16, 'clay'), l(50, 34, 50, 84, 'moss')],
  'У': [l(22, 16, 48, 54, 'sage'), l(78, 16, 36, 86, 'slate')],
  'Ф': [p('M44 26 A22 24 0 0 0 44 74', 'clay'), p('M56 26 A22 24 0 0 1 56 74', 'moss'), l(50, 10, 50, 90, 'brown')],
  'Х': [l(22, 16, 78, 84, 'clay'), l(78, 16, 62, 36, 'moss'), l(38, 64, 22, 84, 'moss'), o(50, 50, 8, 'amber')],
  'Ц': [l(24, 16, 24, 72, 'moss'), l(70, 16, 70, 72, 'slate'), l(24, 84, 72, 84, 'brown'), o(86, 92, 7, 'amber')],
  'Ч': [p('M26 16 V38 Q26 54 46 54 H58', 'sage'), l(74, 16, 74, 84, 'moss')],
  'Ш': [l(20, 16, 20, 70, 'moss'), l(50, 16, 50, 70, 'clay'), l(80, 16, 80, 70, 'slate'), l(20, 86, 80, 86, 'brown')],
  'Щ': [l(18, 16, 18, 70, 'moss'), l(46, 16, 46, 70, 'clay'), l(74, 16, 74, 70, 'slate'), l(18, 86, 74, 86, 'brown'), o(88, 92, 7, 'amber')],
  'Ъ': [l(12, 16, 26, 16, 'sage'), l(36, 16, 36, 84, 'moss'), SOFT_BOWL(52)],
  'Ы': [l(20, 16, 20, 84, 'moss'), SOFT_BOWL(34), l(84, 16, 84, 84, 'slate')],
  'Ь': [l(30, 16, 30, 84, 'moss'), SOFT_BOWL(46)],
  'Э': [p('M24 24 A34 34 0 0 1 82 50', 'slate'), p('M82 50 A34 34 0 0 1 24 76', 'plum'), l(40, 50, 62, 50, 'clay')],
  'Ю': [l(16, 16, 16, 84, 'moss'), l(28, 50, 40, 50, 'sage'), p('M66 18 A18 32 0 0 0 66 82', 'clay'), p('M66 82 A18 32 0 0 0 66 18', 'slate')],
  'Я': [l(72, 16, 72, 84, 'slate'), p('M56 16 H46 A17 17 0 0 0 46 50 H56', 'clay'), l(50, 60, 26, 84, 'brown')],
};

/** Латиница: совпадающие по виду буквы берут кириллический глиф. */
const LAT: Record<string, GlyphPart[]> = {
  A: CYR['А'], B: CYR['В'], C, E: CYR['Е'], H: CYR['Н'], K: CYR['К'], M: CYR['М'], O: CYR['О'], P: CYR['Р'], T: CYR['Т'], X: CYR['Х'],
  D: [l(26, 16, 26, 84, 'moss'), p('M42 16 H48 A34 34 0 0 1 48 84 H42', 'clay')],
  F: [l(28, 16, 28, 84, 'moss'), l(46, 16, 76, 16, 'clay'), l(46, 50, 66, 50, 'sage')],
  G: [C[0], p('M18 50 A34 34 0 0 0 80 66', 'plum'), l(58, 52, 80, 52, 'clay')],
  I: [l(34, 14, 66, 14, 'sage'), l(50, 30, 50, 70, 'moss'), l(34, 86, 66, 86, 'clay')],
  J: [p('M66 16 V60 A20 20 0 0 1 26 64', 'slate'), o(40, 18, 7, 'amber')],
  L: [l(28, 16, 28, 84, 'moss'), l(44, 84, 76, 84, 'clay')],
  N: [l(24, 16, 24, 84, 'moss'), l(76, 16, 76, 84, 'slate'), l(38, 30, 62, 70, 'clay')],
  Q: [...O, l(62, 66, 84, 88, 'brown')],
  R: [l(28, 16, 28, 84, 'slate'), R_BOWL, l(48, 58, 76, 84, 'brown')],
  S: [p('M70 22 Q50 6 32 22 Q24 42 50 50', 'slate'), p('M50 50 Q78 58 68 78 Q50 94 28 78', 'plum')],
  U: [p('M24 16 V58 A26 26 0 0 0 50 84', 'moss'), p('M50 84 A26 26 0 0 0 76 58 V16', 'slate')],
  V: [l(20, 16, 46, 82, 'clay'), l(80, 16, 54, 82, 'brown'), o(50, 38, 9, 'amber')],
  W: [l(14, 16, 28, 84, 'moss'), l(86, 16, 72, 84, 'slate'), l(38, 72, 50, 36, 'sage'), l(50, 36, 62, 72, 'clay')],
  Y: [l(22, 16, 46, 48, 'sage'), l(78, 16, 54, 48, 'clay'), l(50, 62, 50, 86, 'moss')],
  Z: [l(20, 16, 80, 16, 'sage'), l(74, 30, 26, 70, 'clay'), l(20, 84, 80, 84, 'brown')],
};

/** Запасной глиф — бусины: цифра, эмодзи, другой алфавит, пустое имя. */
export const FALLBACK_GLYPH: GlyphPart[] = [o(32, 56, 13, 'moss'), o(68, 56, 13, 'clay'), o(50, 26, 9, 'amber')];

export const GLYPHS: Readonly<Record<string, GlyphPart[]>> = { ...CYR, ...LAT };

/** Первая буква имени → её глиф; регистр не важен, нет буквы в наборе — запасной. */
export function letterGlyph(name: string): GlyphPart[] {
  const ch = name.trim().charAt(0).toUpperCase();
  return GLYPHS[ch] ?? FALLBACK_GLYPH;
}
