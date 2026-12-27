// @vitest-environment node
// Нижнее меню телефона (docs/design/REDESIGN_2026-10.md, «3 · Яркий»): фон страницы, мягкая тень, выбранный
// пункт — пилюля; без размытия и градиента, токенов «стекла» --glass-* в CSS нет.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseRules } from './cssRules.test-helpers';

const GLASS = /backdrop-filter|filter:\s*blur|background[^:;]*:[^;]*gradient/;

/** Объявления «стекла» в правилах самой полосы и её пунктов (`.mobile-nav`, `.mobile-nav-item…`). */
function glassyNav(css: string): string[] {
  return parseRules(css)
    .filter((r) => r.selectors.some((s) => s === '.mobile-nav' || s.startsWith('.mobile-nav-item')))
    .filter((r) => GLASS.test(r.body))
    .map((r) => `${r.selectors.join(', ')} { ${r.body.trim()} }`);
}

function cssFiles(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true, recursive: true })
    .filter((e) => e.isFile() && e.name.endsWith('.css'))
    .map((e) => join(e.parentPath, e.name));
}

describe('нижнее меню телефона', () => {
  const indexCss = readFileSync(join(__dirname, '../index.css'), 'utf8');
  const own = (sel: string) => parseRules(indexCss).filter((r) => !r.media && r.selectors.includes(sel)).map((r) => r.body).join(';');

  it('у .mobile-nav и её пунктов нет размытия и градиента; фон — фон страницы, выбранный пункт — пилюля', () => {
    expect(glassyNav(indexCss)).toEqual([]);
    expect(own('.mobile-nav')).toMatch(/background:\s*var\(--bg\)/);
    expect(own('.mobile-nav-item')).toContain('border-radius: var(--r-pill)');
    expect(own('.mobile-nav-item.active')).toContain('background: var(--accent-soft)');
  });

  it('контрольный образец: капсула-«стекло» находится', () => {
    const capsule = '.mobile-nav { background: linear-gradient(180deg, #fff, #eee); }'
      + ' .mobile-nav-item.active { backdrop-filter: blur(4px); }';
    expect(glassyNav(capsule)).toHaveLength(2);
  });

  it('токенов --glass-* нет ни в одном CSS сайта и shared/', () => {
    const roots = [join(__dirname, '..'), join(__dirname, '../../../shared/src')];
    const hits = roots.flatMap(cssFiles).filter((f) => readFileSync(f, 'utf8').includes('--glass-'));
    expect(hits).toEqual([]);
  });
});
