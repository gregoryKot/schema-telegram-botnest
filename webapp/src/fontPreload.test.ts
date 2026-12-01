// Preload шрифтов в index.html и @font-face в стилях обязаны совпадать (правило №4):
// файл первого экрана без preload приходит после отрисовки, и текст меняет ширину.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const read = (p: string) => readFileSync(resolve(__dirname, p), 'utf8');
const html = read('../index.html');
const css = [read('./styles/cabinet.css'), read('../../shared/src/theme/fonts.css')].join('\n');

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

  it('Manrope (весь текст интерфейса) и Literata (заголовки, экран загрузки) — в preload целиком', () => {
    expect(urlsOf('Manrope').length).toBe(2);
    expect(urlsOf('Literata').length).toBe(3);
    for (const url of [...urlsOf('Manrope'), ...urlsOf('Literata')]) expect(preloaded, url).toContain(url);
  });

  it('запасной Spectral в preload не идёт: первому экрану он не нужен', () => {
    for (const url of urlsOf('Spectral')) expect(preloaded).not.toContain(url);
  });

  it('Literata не подменяет запасной шрифт на глазах: font-display block', () => {
    for (const f of faces.filter((x) => x.family === 'Literata')) expect(f.display, f.url).toBe('block');
  });
});
