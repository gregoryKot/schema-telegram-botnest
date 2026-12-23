// @vitest-environment node
// Кегль и межстрочный в CSS — в rem, не в px: иначе системное увеличение шрифта не работает (WCAG 1.4.4).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const PX_FONT = /(?<![\w-])(?:font-size|font|line-height|--fs-[a-z]+)\s*:[^;{}]*?(?<![\w.-])[1-9]\d*(?:\.\d+)?px/g;
const pxFonts = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '').match(PX_FONT) ?? [];

const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(join(dir, e.name)) : e.name.endsWith('.css') ? [join(dir, e.name)] : []);

describe('кегли в CSS — в rem', () => {
  it('проверка видит px и пропускает rem', () => {
    expect(pxFonts('a { font-size: 13px; } b { font: 600 14px/1.2 var(--sans) }')).toHaveLength(2);
    expect(pxFonts('a { font-size: clamp(1rem, 5vw, 2rem); line-height: 1.5 }')).toEqual([]);
  });

  it('в стилях сайта и shared/ нет кеглей в px', () => {
    const root = resolve(__dirname, '../../..');
    const bad = [...walk(join(root, 'webapp/src')), ...walk(join(root, 'shared/src'))]
      .flatMap((f) => pxFonts(readFileSync(f, 'utf8')).map((m) => `${f.slice(root.length + 1)}: ${m}`));
    expect(bad).toEqual([]);
  });
});
