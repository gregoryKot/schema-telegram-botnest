// Шрифты листа через шов: загрузчик берёт настоящие файлы из public, jsPDF их регистрирует,
// и у каждого знака, который пропускает cleanText, есть рисунок во всех начертаниях.
import { readFileSync, readdirSync } from 'node:fs';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { buildSheet } from '../sheets/buildSheet';
import { renderSheet } from './renderSheet';
import { FONT } from './theme';
import { cleanText } from './wrap';

const DIR = 'public/fonts/pdf';
const asked: string[] = [];
const fromDisk = (url: string) => {
  const { pathname } = new URL(url, 'https://x.test');
  asked.push(pathname.replace('/fonts/pdf/', ''));
  return Promise.resolve(new Response(readFileSync(`public${pathname}`)));
};

/** Свежий модуль: загрузчик запоминает шрифты на всю вкладку. */
async function loader() {
  vi.resetModules();
  return (await import('./loadFonts')).loadSheetFonts;
}

beforeEach(() => {
  asked.length = 0;
  vi.stubGlobal('fetch', vi.fn(fromDisk));
});

describe('шрифты печатного листа', () => {
  it('загрузчик берёт ровно те TTF, что лежат в папке, рядом — лицензия', async () => {
    const fonts = await (await loader())();
    const files = readdirSync(DIR);
    expect([...asked].sort()).toEqual(files.filter((f) => f.endsWith('.ttf')).sort());
    expect(readFileSync(`${DIR}/LICENSE`, 'utf8')).toContain('SIL OPEN FONT LICENSE');
    for (const data of Object.values(fonts)) expect(Buffer.from(data as string, 'base64').readUInt32BE(0)).toBe(0x00010000);
  });

  it('второй лист шрифты не качает, а после сбоя сети качает заново', async () => {
    const load = await loader();
    vi.stubGlobal('fetch', vi.fn(() => Promise.resolve(new Response('', { status: 503 }))));
    await expect(load()).rejects.toThrow('503');
    vi.stubGlobal('fetch', vi.fn(fromDisk));
    await load();
    await load();
    expect(asked).toHaveLength(4);
  });

  it('Geologica и Onest зарегистрированы, и ни один разрешённый знак не выходит пустым квадратом', async () => {
    const doc = renderSheet(buildSheet({ id: 'belief' }, (ty) => ty), await (await loader())());
    expect(doc.getFontList()).toMatchObject({ [FONT.serif]: ['normal'], [FONT.text]: ['normal', 'medium', 'bold'] });

    const allowed = Array.from({ length: 0xffff }, (_, c) => c).filter((c) => c > 0x20 && cleanText(`a${String.fromCharCode(c)}a`).includes(String.fromCharCode(c), 1) && c !== 0x61);
    expect(allowed.length).toBeGreaterThan(250);
    for (const [family, style] of [[FONT.serif, 'normal'], [FONT.text, 'normal'], [FONT.text, 'medium'], [FONT.text, 'bold']]) {
      const { metadata } = doc.setFont(family, style).getFont() as unknown as { metadata: { characterToGlyph(code: number): number } };
      expect([family, style, allowed.filter((c) => !metadata.characterToGlyph(c)).map((c) => c.toString(16))]).toEqual([family, style, []]);
    }
  });
});
