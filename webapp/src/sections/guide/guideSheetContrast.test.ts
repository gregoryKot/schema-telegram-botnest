// @vitest-environment node
// Текст на каждом листе набора читается (≥4.5:1) в светлой и тёмной теме.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { contrastRatio, extractBlock, oklchRgb, overlay, parseColor, resolveToken, type Rgb } from '../../test-support/cssContrast';
import { PAPER_HUE } from '../../../../shared/src/theme/paperHue';
import { PAPER_SHEET } from '../../../../shared/src/theme/paperSheet';

const read = (f: string) => readFileSync(join(__dirname, '..', '..', f), 'utf8');
const INDEX = read('index.css');
const PAPER = read('styles/paper.css');
const num = (re: RegExp) => Number(PAPER.match(re)![1]);
// Из формул paper.css: светлота в тёмной теме и сдвиг наведения (светлота, насыщенность).
const NIGHT = num(/--sheet: [^;]*\+ ([\d.]+) \* \(1 - var\(--sheet-day\)\)/);
const NIGHT_HOVER = num(/--sheet-hover: [^;]*\+ ([\d.]+) \* \(1 - var\(--sheet-day\)\)/);
const HOVER_L = num(/--sheet-hover: [^;]*var\(--sheet-l\) \+ ([\d.]+)/);
const HOVER_C = num(/--sheet-hover: [^;]*var\(--sheet-c\) \+ ([\d.]+)/);
const TEXT = ['--text', '--text-sub', '--text-muted', '--accent'];

/** Токены, не дотягивающие на этом листе; полупрозрачный цвет смешивается с фоном листа. */
function unreadable(theme: string, bg: Rgb): string[] {
  return TEXT.flatMap((token) => {
    const { rgb, alpha } = parseColor(resolveToken(theme, token));
    const ratio = contrastRatio(overlay(rgb, alpha, bg), bg);
    return ratio < 4.5 ? [`${token} ${ratio.toFixed(2)}`] : [];
  });
}

const THEMES = {
  light: { tokens: extractBlock(INDEX, ':root, html[data-theme="light"]'), l: (own: number) => own, hover: (own: number) => own + HOVER_L },
  dark: { tokens: extractBlock(INDEX, 'html[data-theme="dark"]'), l: () => NIGHT, hover: () => NIGHT_HOVER },
};

describe.each(Object.entries(THEMES))('контраст листов «Справочника», тема %s', (_, { tokens, l, hover }) => {
  it.each(Object.entries(PAPER_SHEET))('лист %s: в покое и под наведением', (name, [own, c]) => {
    const h = PAPER_HUE[name as keyof typeof PAPER_HUE];
    expect(unreadable(tokens, oklchRgb(l(own), c, h))).toEqual([]);
    expect(unreadable(tokens, oklchRgb(hover(own), c + HOVER_C, h))).toEqual([]);
  });

  it('красный образец: на листе средней светлоты текст не читается', () => {
    expect(unreadable(tokens, oklchRgb(0.6, 0.05, PAPER_HUE.sky)).length).toBeGreaterThan(0);
  });
});
