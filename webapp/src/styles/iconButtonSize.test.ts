// @vitest-environment node
// Круглая кнопка одна: круг 40, нажатие 44 (::before) — размер задаёт только cabinet.css (docs/STYLE.md, «Знаковая кнопка»).
import { describe, expect, it } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseRules } from './cssRules.test-helpers';

const SRC = join(__dirname, '..');
/** Селектор → почему у него свой размер. */
const EXCEPTIONS: Record<string, string> = {
  '.ds-btn.mm2-tb-btn': 'таблетка тулбара карты: рядом со знаком бывает слово, высота те же 40',
  '.ds-btn.mm2-tb-btn.mm2-zoom-pct': 'процент масштаба: ширина не прыгает от числа цифр',
  '.mm2-ear.is-closed': 'свёрнутая палитра: полоса во всю высоту, а не круг',
};
const SIZE = /(?:^|[;\s])(?:min-|max-)?(?:width|height|inline-size|block-size)\s*:/;

/** Свои классы кнопок .ds-btn--icon из разметки: `className="ds-btn ds-btn--icon ps-x"` → ps-x. */
export function iconClasses(sources: string[]): string[] {
  const own = sources.flatMap((s) => [...s.matchAll(/["'`]([\w\s-]*\bds-btn--icon\b[\w\s-]*)/g)].flatMap((m) => m[1].split(/\s+/)));
  return [...new Set(own)].filter((c) => c && c !== 'ds-btn');
}

/** Правила, которые задают размер самой кнопке (последнее звено селектора). */
export function resized(css: string, classes: string[]): string[] {
  const own = new RegExp(`\\.(?:${classes.join('|')})(?![\\w-])`);
  return parseRules(css).filter((r) => SIZE.test(r.body)).flatMap((r) => r.selectors.filter((s) => {
    const last = s.replace(/:not\([^)]*\)/g, '').split(/[\s>+~]+(?![^(]*\))/).at(-1) ?? '';
    return own.test(last) && !last.includes('::');
  }));
}

const files = (readdirSync(SRC, { recursive: true }) as string[]).filter((f) => !/\.test\.|test-helpers/.test(f));
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');

describe('размер .ds-btn--icon', () => {
  const classes = iconClasses(files.filter((f) => f.endsWith('.tsx')).map(read));
  const found = files.filter((f) => f.endsWith('.css')).flatMap((f) => resized(read(f), classes).map((sel) => ({ f, sel })));

  it('экран не задаёт кнопке свой размер', () => {
    expect(classes).toEqual(expect.arrayContaining(['ds-btn--icon', 'ps-x', 'tb-del', 'mm2-x']));
    expect(found.filter(({ f, sel }) => !(f.endsWith('cabinet.css') && sel === '.ds-btn--icon') && !(sel in EXCEPTIONS))).toEqual([]);
  });

  it('исключения живые', () => {
    for (const sel of Object.keys(EXCEPTIONS)) expect(found.map((x) => x.sel), sel).toContain(sel);
  });

  it('образец: размер у своего класса и под @media пойман; ::before, соседний класс и отступ — нет', () => {
    const own = iconClasses(['<b className="ds-btn ds-btn--icon a-x" />', '`ds-btn ds-btn--icon b-y${on}`']);
    expect(own).toEqual(['ds-btn--icon', 'a-x', 'b-y']);
    expect(resized('.p .a-x { width: 44px; } @media (pointer: coarse) { .ds-btn.b-y { min-height: 44px; } }', own)).toEqual(['.p .a-x', '.ds-btn.b-y']);
    expect(resized('.a-x::before { width: 44px; } .a-x-more { height: 9px; } .a-x > svg { width: 9px; } .a-x { margin: 4px; }', own)).toEqual([]);
  });
});
