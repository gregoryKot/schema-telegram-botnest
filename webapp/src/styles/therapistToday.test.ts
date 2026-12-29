// @vitest-environment node
// «Сегодня» терапевта: сессии — в акцентном поле, ближайшая — белой плиткой; цвет — токенами.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';

const css = readFileSync(join(__dirname, 'therapist-today.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const rule = (sel: string) =>
  css.match(new RegExp(`(?:^|[}\\s])${sel.replace(/[.-]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';

describe('therapist-today.css', () => {
  it('на бумаге нет токенов --on-panel-* и заливочных --c-* цветом текста', () => {
    expect(css).not.toMatch(/--on-panel-/);
    expect(css).not.toMatch(/color:\s*var\(--c-/);
  });
  it('длинное имя — до двух строк и многоточие, в приветствии и в плитке сессии', () => {
    for (const sel of ['.tt-page .tt-head h1.pp-hero-title', '.tt-sess .ds-list-title']) {
      expect(rule(sel)).toContain('-webkit-line-clamp: 2');
      expect(rule(sel)).toContain('overflow-wrap: break-word');
    }
  });
  it('поле акцентное; плитка сессии: время слева, имя справа; ближайшая — на белом', () => {
    expect(rule('.tt-sess-wrap')).toContain('background: var(--accent)');
    expect(rule('.tt-page .gr-list .gr-rows.tt-sess > .gr-row.gr-row--paper')).toContain('grid-template-columns: auto minmax(0, 1fr)');
    expect(rule('.tt-page .gr-list .gr-rows.tt-sess > .gr-row.gr-row--paper.is-next')).toContain('background: var(--surface)');
  });
  it('ряд сессий заполнен: перенос, до трёх в ряд, неполный хвост растягивается', () => {
    expect(rule('.tt-page .gr-list .gr-rows.tt-sess')).toContain('flex-wrap: wrap');
    expect(rule('.tt-page .gr-list .gr-rows.tt-sess > .gr-row.gr-row--paper')).toContain('flex: 1 1 calc((100% - 24px) / 3)');
  });
});
