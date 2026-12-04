import { describe, expect, it } from 'vitest';
import { FALLBACK_GLYPH, GLYPHS, letterGlyph } from './clientLetterGlyphs';
import { PAPER } from './paper';

const CYRILLIC = 'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯ';
const LATIN = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';

describe('буква клиента', () => {
  it('у каждой буквы кириллицы и латиницы свой глиф, не запасной', () => {
    for (const ch of CYRILLIC + LATIN) {
      expect(GLYPHS[ch], ch).toBeDefined();
      expect(GLYPHS[ch], ch).not.toBe(FALLBACK_GLYPH);
    }
  });
  it('первая буква имени без учёта регистра и пробелов', () => {
    expect(letterGlyph('  анна')).toBe(GLYPHS['А']);
    expect(letterGlyph('ёжик')).toBe(GLYPHS['Ё']);
    expect(letterGlyph('kate')).toBe(GLYPHS.K);
  });
  it('цифра, эмодзи, чужой алфавит, пустое имя — запасной глиф', () => {
    for (const name of ['7 класс', '🙂', 'Ωmega', 'ĳ', '']) expect(letterGlyph(name), name).toBe(FALLBACK_GLYPH);
  });
  it('цвета — из бумаги знаков (PAPER), точки — в поле 100×100', () => {
    for (const parts of [...Object.values(GLYPHS), FALLBACK_GLYPH]) {
      for (const g of parts) {
        expect(PAPER[g.ink]).toBeTruthy();
        const xs = g.kind === 'line' ? [g.x1, g.y1, g.x2, g.y2] : g.kind === 'dot' ? [g.cx, g.cy] : (g.d.match(/\d+/g) ?? []).map(Number);
        for (const v of xs) expect(v >= 0 && v <= 100, String(v)).toBe(true);
      }
    }
  });
});
