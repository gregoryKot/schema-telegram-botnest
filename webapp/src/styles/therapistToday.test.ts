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
  it('длинное имя терапевта в заголовке переносится, а не обрезается', () => {
    expect(rule('.tt-page .tt-head h1.pp-hero-title')).toContain('overflow-wrap: anywhere');
  });
  it('поле акцентное; плитка сессии: время слева, имя справа; ближайшая — на белом', () => {
    expect(rule('.tt-sess-wrap')).toContain('background: var(--accent)');
    expect(rule('.tt-page .gr-list .gr-rows.tt-sess > .gr-row.gr-row--paper')).toContain('grid-template-columns: auto minmax(0, 1fr)');
    expect(rule('.tt-page .gr-list .gr-rows.tt-sess > .gr-row.gr-row--paper.is-next')).toContain('background: var(--surface)');
  });
});
