// Краски PDF-листа — числами, поэтому сверяются со светлыми токенами сайта (правило №4).
import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buildSheet } from '../sheets/buildSheet';
import * as theme from './theme';

const css = readFileSync('src/index.css', 'utf8');
const tokens = readFileSync('../shared/src/theme/tokens.css', 'utf8');
/** Первое объявление токена — светлая тема. */
const token = (name: string) => {
  const hex = new RegExp(`${name}:\\s*#([0-9a-f]{6})`).exec(css)?.[1] ?? '';
  return [0, 2, 4].map((i) => parseInt(hex.slice(i, i + 2), 16));
};

describe('краски печатного листа', () => {
  it.each([
    ['INK', '--text'], ['SOFT', '--text-sub'], ['HINT_INK', '--text-muted'], ['FAINT', '--line-control'],
    ['LINE', '--line-hover'], ['ACCENT', '--accent'], ['CORAL', '--art-coral'], ['WHITE', '--bg'],
  ] as const)('%s — это %s', (key, name) => {
    expect(theme[key]).toEqual(token(name));
  });

  it('потребности на колесе — те же цвета, что на экране', () => {
    const wheel = buildSheet({ id: 'wheel' }, (ty) => ty).blocks.find((b) => b.kind === 'wheel');
    expect(wheel?.kind === 'wheel' && wheel.sectors.map((s) => s.color)).toEqual([1, 2, 3, 4, 5].map((n) => token(`--need-${n}`)));
  });

  it('шрифты листа — шрифты сайта', () => {
    expect(tokens).toContain(`--font-serif: '${theme.FONT.serif}'`);
    expect(tokens).toContain(`--font-sans: '${theme.FONT.text}'`);
  });
});
