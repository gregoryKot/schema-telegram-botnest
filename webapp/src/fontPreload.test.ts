// Preload шрифтов в index.html и @font-face в стилях обязаны совпадать (правило №4):
// файл первого экрана без preload приходит после отрисовки, и текст меняет ширину.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (p: string) => readFileSync(resolve(__dirname, p), 'utf8');
const html = read('../index.html');
const css = read('../../shared/src/theme/fonts.css');

const preloaded = [...html.matchAll(/<link rel="preload" href="(\/fonts\/[^"]+)" as="font"/g)].map((m) => m[1]);
const faces = [...css.matchAll(/@font-face\s*\{[^}]*\}/g)].map((m) => ({
  family: /font-family:\s*'([^']+)'/.exec(m[0])?.[1] ?? '',
  display: /font-display:\s*(\w+)/.exec(m[0])?.[1] ?? '',
  url: /url\('([^']+)'\)/.exec(m[0])?.[1] ?? '',
}));
const urlsOf = (family: string) => faces.filter((f) => f.family === family).map((f) => f.url);

describe('preload шрифтов', () => {
  it('каждый файл из preload лежит в public/fonts и объявлен в @font-face', () => {
    expect(preloaded.length).toBeGreaterThan(0);
    for (const href of preloaded) {
      expect(existsSync(resolve(__dirname, '../public', `.${href}`)), href).toBe(true);
      expect(faces.map((f) => f.url), href).toContain(href);
    }
  });

  it('первый экран: Onest (текст) 400/600 и Geologica (заголовки) 600/700 — в preload, кириллица и латиница', () => {
    for (const [family, weight] of [['Onest', 400], ['Onest', 600], ['Geologica', 600], ['Geologica', 700]] as const) {
      const urls = urlsOf(family).filter((u) => u.includes(`-${weight}-`));
      expect(urls.length, `${family} ${weight}`).toBe(2);
      for (const url of urls) expect(preloaded, url).toContain(url);
    }
  });

  it('Manrope (карточка визитки) в preload не идёт', () => {
    for (const url of urlsOf('Manrope')) expect(preloaded).not.toContain(url);
  });

  it('текст виден сразу, пока шрифт грузится: font-display swap', () => {
    expect(faces.length).toBeGreaterThan(0);
    for (const f of faces) expect(f.display, f.url).toBe('swap');
  });
});
