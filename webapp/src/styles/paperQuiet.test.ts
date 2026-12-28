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
    [[]], [['main']], [['main main--cabinet']], [['main main--cabinet', 'tk-ov']], [['main main--cabinet', 'ds-page gr-page tt-page']], [['main main--cabinet', 'ds-page gr-page tc-page']],
  ])('вне справочника %j — тихий лист без оттенка', (ancestors) => {
    expect(fills(...ancestors)).toEqual(['var(--paper-tint)']);
  });

  it.each([[['ds-page gr-page']], [['gd-page pa-page']], [['cfs-panel', 'cfs-body', 'gr-column gr-ref']]])('в справочнике %j — лист своего оттенка', (ancestors) => {
    expect(fills(...ancestors)).toEqual(['var(--paper-tint)', 'var(--sheet)']);
    expect(rules.find((r) => r.body.includes('--sheet:'))?.body).toContain('var(--h))'); // числа — guideSheetPalette.test.ts
  });

  // Панель из карточки клиента не имеет предка .gr-page: цвет держится на классе тела справочника.
  it.each(['GuideReference', 'GuideReferenceSkeleton'])('%s несёт .gr-ref', (name) => {
    expect(readFileSync(join(process.cwd(), `src/sections/guide/${name}.tsx`), 'utf8')).toContain('gr-column gr-ref');
  });

  // Строка Справочника красится от --sheet; вне «Справочника» его задаёт свой блок, иначе плитка прозрачна.
  it('плитки «Приглашения и архив» — тихий лист и в покое, и под курсором', () => {
    expect(read('therapist-clients.css').match(/\.tc-archive \.pp-paper\s*\{([^}]*)\}/)?.[1])
      .toMatch(/--sheet:\s*var\(--paper-tint\);\s*--sheet-hover:\s*var\(--paper-sunk\)/);
  });

  // Копии бумаги вне справочника остаются, только где цвет несёт смысл: выбранное, потребность, знак, статус.
  it('копии бумаги своего оттенка — только в перечисленных файлах', () => {
    const dir = join(process.cwd(), 'src/styles');
    const where = readdirSync(dir).filter((f) => f.endsWith('.css') && /(background|--strokes-edge):\s*oklch\(0\.(915|895) 0\.0[34]5? var\(--h/.test(read(f)));
    expect(where.sort()).toEqual([
      'history.css', 'modemap-paper.css', 'paper-app.css', 'paper.css', 'plans.css', 'sheet-childhood.css', 'sheet-modemap.css',
      'sheet-tracker.css',
    ]);
  });
});
