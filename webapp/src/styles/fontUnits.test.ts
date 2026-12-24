// @vitest-environment node
// Кегль и межстрочный в CSS и инлайновый кегль в TSX — в rem, не в px: иначе системное увеличение шрифта не работает (WCAG 1.4.4).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join, resolve } from 'node:path';

const PX_FONT = /(?<![\w-])(?:font-size|font|line-height|--fs-[a-z]+|--label-size)\s*:[^;{}]*?(?<![\w.-])[1-9]\d*(?:\.\d+)?px/g;
const pxFonts = (css: string) => css.replace(/\/\*[\s\S]*?\*\//g, '').match(PX_FONT) ?? [];

// Значение fontSize целиком: строки, тернарники, числа; до запятой или скобки объекта.
const TSX_FONT = /\bfontSize(?:\s*:|=(?=[{"']))\s*\{?((?:'[^'\n]*'|"[^"\n]*"|[^,'"{}\n;])+)/g;
const PX_VALUE = /\d(?:\.\d+)?px|(?:^|[?:])\s*\d*\.?\d+\s*(?=$|:)/;
const pxTsx = (src: string) => [
  ...[...src.matchAll(TSX_FONT)].filter((m) => PX_VALUE.test(m[1].trim())).map((m) => m[0].trim()),
  ...(src.match(/font-size\s*:\s*[\d.]+px/g) ?? []),
];
// Геометрия схемы случая посчитана в px (diagramMeasure): кегль растянул бы текст из фигур.
const FIXED_GEOMETRY = 'shared/src/therapy/conceptGraph/diagram/';

const root = resolve(__dirname, '../../..');
const walk = (dir: string, ext: RegExp): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? walk(join(dir, e.name), ext) : ext.test(e.name) ? [join(dir, e.name)] : []);
const offenders = (ext: RegExp, find: (src: string) => string[]) =>
  ['webapp/src', 'shared/src'].flatMap((d) => walk(join(root, d), ext))
    .map((f) => [f.slice(root.length + 1), f] as const)
    .filter(([rel]) => !rel.startsWith(FIXED_GEOMETRY) && !/\.(test|spec|test-helpers)\./.test(rel))
    .flatMap(([rel, f]) => find(readFileSync(f, 'utf8')).map((m) => `${rel}: ${m}`));

describe('кегли в CSS — в rem', () => {
  it('проверка видит px и пропускает rem', () => {
    expect(pxFonts('a { font-size: 13px; } b { font: 600 14px/1.2 var(--sans) }')).toHaveLength(2);
    expect(pxFonts('a { font-size: clamp(1rem, 5vw, 2rem); line-height: 1.5 }')).toEqual([]);
  });

  it('в стилях сайта и shared/ нет кеглей в px', () => {
    expect(offenders(/\.css$/, pxFonts)).toEqual([]);
  });
});

describe('инлайновые кегли в TSX — в rem', () => {
  it('проверка видит число, px, тернарник, clamp, атрибут и <style>', () => {
    expect(pxTsx(`{ fontSize: 13, color: x }`)).toHaveLength(1);
    expect(pxTsx(`{ fontSize: '13px' }`)).toHaveLength(1);
    expect(pxTsx(`{ fontSize: a === 'sm' ? 11 : '1rem' }`)).toHaveLength(1);
    expect(pxTsx(`{ fontSize: 'clamp(26px,6vw,40px)' }`)).toHaveLength(1);
    expect(pxTsx(`<b fontSize={12} />`)).toHaveLength(1);
    expect(pxTsx(`.a { font-size: 15px; }`)).toHaveLength(1);
  });

  it('пропускает rem, токен, переменную и расчёт', () => {
    expect(pxTsx(`{ fontSize: '0.8125rem', width: 13 }`)).toEqual([]);
    expect(pxTsx(`{ fontSize: a ? '1rem' : 'var(--fs-body)' }`)).toEqual([]);
    expect(pxTsx(`<P fontSize={subFs - 1.5} />; const b = { fontSize: subFs - 1 }`)).toEqual([]);
  });

  it('в коде сайта и shared/ нет кеглей в px', () => {
    expect(offenders(/\.tsx?$/, pxTsx)).toEqual([]);
  });
});
