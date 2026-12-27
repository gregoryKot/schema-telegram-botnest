// @vitest-environment jsdom
// Лист .pp-paper тихий по умолчанию; цвет своего оттенка — только в «Справочнике» (.gr-page, .gd-page).
import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const read = (f: string) => readFileSync(join(process.cwd(), 'src/styles', f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
let rules: { sel: string; body: string }[] = [];

beforeAll(() => {
  rules = [...read('paper.css').matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({ sel: m[1].trim(), body: m[2] }));
});

/** Фоны всех правил paper.css, что подходят листу под такими предками. */
function fills(...ancestors: string[]): string[] {
  document.body.innerHTML = `${ancestors.map((c) => `<div class="${c}">`).join('')}<div class="pp-paper" id="leaf"></div>${'</div>'.repeat(ancestors.length)}`;
  const leaf = document.getElementById('leaf')!;
  return rules.filter((r) => !r.sel.startsWith('@') && !r.sel.includes(':hover') && leaf.matches(r.sel))
    .flatMap((r) => [...r.body.matchAll(/(?:^|;)\s*background:\s*([^;]+)/g)].map((m) => m[1].trim()));
}

describe('.pp-paper: цвет только в «Справочнике»', () => {
  it.each([
    [[]], [['main']], [['main main--cabinet']], [['main main--cabinet', 'tk-ov']], [['main main--cabinet', 'ds-page gr-page tt-page']],
  ])('вне справочника %j — тихий лист без оттенка', (ancestors) => {
    expect(fills(...ancestors)).toEqual(['var(--paper-tint)']);
  });

  it.each([[['ds-page gr-page']], [['gd-page pa-page']]])('в справочнике %j — лист своего оттенка', (ancestors) => {
    expect(fills(...ancestors)).toEqual(['var(--paper-tint)', 'var(--sheet)']);
    expect(rules.find((r) => r.body.includes('--sheet:'))?.body).toContain('--sheet: oklch(0.915 0.03 var(--h))');
  });

  // Копии бумаги вне справочника остаются, только где цвет несёт смысл: выбранное, потребность, знак, статус.
  it('копии бумаги своего оттенка — только в перечисленных файлах', () => {
    const dir = join(process.cwd(), 'src/styles');
    const where = readdirSync(dir).filter((f) => f.endsWith('.css') && /(background|--strokes-edge):\s*oklch\(0\.(915|895) 0\.0[34]5? var\(--h/.test(read(f)));
    expect(where.sort()).toEqual([
      'history.css', 'modemap-paper.css', 'paper-app.css', 'paper.css', 'plans.css', 'sheet-childhood.css', 'sheet-modemap.css',
      'sheet-tracker.css', 'therapist-clients.css',
    ]);
  });
});
