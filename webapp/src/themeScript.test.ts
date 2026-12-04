// Тема до первой отрисовки (`public/theme.js`). Файл лежит в public/ — его
// никто не импортирует, поэтому тест читает его с диска и исполняет с
// поддельными window/document/localStorage (образец — maxBridgeLoader.test.ts).
// Аудит 2026-10 (I4): раньше это был инлайн-<script>, который CSP блокировал.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const SOURCE = readFileSync(resolve(__dirname, '../public/theme.js'), 'utf8');
const INDEX_HTML = readFileSync(resolve(__dirname, '../index.html'), 'utf8');
// Фон до загрузки CSS обязан совпадать с --bg обеих тем (правило №4): литералы сверяются с index.css.
const CSS = readFileSync(resolve(__dirname, './index.css'), 'utf8');
const BG_LIGHT = /--bg:\s*(#[0-9a-f]{6});/i.exec(CSS)?.[1];
const BG_DARK = /html\[data-theme="dark"\]\s*\{[^}]*?--bg:\s*(#[0-9a-f]{6});/i.exec(CSS)?.[1];

// Бумага визитки: --pq-paper светлой и тёмной темы (styles/plaque.css), сверка с литералами theme.js.
const PLAQUE = readFileSync(resolve(__dirname, './styles/plaque.css'), 'utf8');
const PAPER_LIGHT = /--pq-paper:\s*(#[0-9a-f]{6});/i.exec(PLAQUE)?.[1];
const PAPER_DARK = /html\[data-theme="dark"\][^{]*\{[^}]*?--pq-paper:\s*(#[0-9a-f]{6});/i.exec(PLAQUE)?.[1];

function runTheme(
  storage: { getItem: (k: string) => string | null },
  host = 'schemehappens.ru',
  systemDark = false,
) {
  const attrs: Record<string, string> = {};
  const root = {
    setAttribute: (k: string, v: string) => {
      attrs[k] = v;
    },
    style: { background: '', colorScheme: '' },
  };
  const document = { documentElement: root };
  const location = { hostname: host };
  const matchMedia = () => ({ matches: systemDark });
  new Function('document', 'localStorage', 'location', 'matchMedia', SOURCE)(
    document,
    storage,
    location,
    matchMedia,
  );
  return { attrs, style: root.style };
}

describe('theme.js (public)', () => {
  it('значения --bg обеих тем найдены в index.css', () => {
    expect(BG_LIGHT).toMatch(/^#[0-9a-f]{6}$/i);
    expect(BG_DARK).toMatch(/^#[0-9a-f]{6}$/i);
  });

  it('тёмная тема — data-theme=dark, тёмный фон и color-scheme', () => {
    const { attrs, style } = runTheme({ getItem: () => 'dark' });
    expect(attrs['data-theme']).toBe('dark');
    expect(style.background).toBe(BG_DARK);
    expect(style.colorScheme).toBe('dark');
  });

  it('светлая тема — атрибут не ставится, фон светлый', () => {
    const { attrs, style } = runTheme({ getItem: () => 'light' });
    expect(attrs['data-theme']).toBeUndefined();
    expect(style.background).toBe(BG_LIGHT);
    expect(style.colorScheme).toBe('light');
  });

  it('ничего не сохранено — светлый фон по умолчанию', () => {
    const { attrs, style } = runTheme({ getItem: () => null });
    expect(attrs['data-theme']).toBeUndefined();
    expect(style.background).toBe(BG_LIGHT);
  });

  it('localStorage бросает (приватный режим) — скрипт не падает, светлая тема', () => {
    const { style } = runTheme({
      getItem: () => {
        throw new Error('SecurityError');
      },
    });
    expect(style.background).toBe(BG_LIGHT);
    expect(style.colorScheme).toBe('light');
  });

  it('index.html подключает его синхронным <script src>, а не инлайном', () => {
    expect(INDEX_HTML).toMatch(/<script src="\/theme\.js"><\/script>/);
  });

  describe('визитка (kotlarewski.*)', () => {
    const CARD = 'kotlarewski.gr';

    it('бумага визитки найдена в plaque.css и отличается от продуктовой', () => {
      expect(PAPER_LIGHT).toMatch(/^#[0-9a-f]{6}$/i);
      expect(PAPER_DARK).toMatch(/^#[0-9a-f]{6}$/i);
      expect(PAPER_LIGHT).not.toBe(BG_LIGHT);
    });

    it('нет выбора — тема системы: светлая → --pq-paper светлой', () => {
      const { attrs, style } = runTheme({ getItem: () => null }, CARD, false);
      expect(style.background).toBe(PAPER_LIGHT);
      expect(attrs['data-theme']).toBeUndefined();
    });

    it('нет выбора, система тёмная → --pq-paper тёмной и data-theme=dark', () => {
      const { attrs, style } = runTheme({ getItem: () => null }, CARD, true);
      expect(style.background).toBe(PAPER_DARK);
      expect(style.colorScheme).toBe('dark');
      expect(attrs['data-theme']).toBe('dark');
    });

    it('сохранённая тема сильнее системной', () => {
      expect(runTheme({ getItem: () => 'light' }, CARD, true).style.background).toBe(PAPER_LIGHT);
      expect(runTheme({ getItem: () => 'dark' }, CARD, false).style.background).toBe(PAPER_DARK);
    });

    it('хост приложения при тёмной системе без выбора остаётся светлым продуктовым', () => {
      expect(runTheme({ getItem: () => null }, 'schemehappens.ru', true).style.background).toBe(BG_LIGHT);
    });

    it('хост-алиас www.kotlarewski.gr тоже визитка', () => {
      expect(runTheme({ getItem: () => null }, 'www.kotlarewski.gr').style.background).toBe(PAPER_LIGHT);
    });
  });
});
