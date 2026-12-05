// @vitest-environment node
// «Сегодня» терапевта: плитки Справочника; сессия — время serif и имя, текст на бумаге — токенами текста.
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
  it('плитка сессии: время слева, имя справа; бумага — от .gr-row--paper справочника', () => {
    expect(rule('.gr-list .gr-rows.tt-sess > .gr-row.gr-row--paper')).toContain('grid-template-columns: auto minmax(0, 1fr)');
    expect(rule('.tt-time')).toContain('var(--serif)');
    expect(css).not.toMatch(/background:/);
  });
});
