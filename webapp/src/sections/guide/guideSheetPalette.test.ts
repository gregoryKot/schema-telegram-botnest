// @vitest-environment node
// Цвет листа «Справочника» берётся только из набора (shared/…/paperHue.ts + paperSheet.ts): CSS и таблицы
// обязаны совпадать с ним (правило №4), а свой цвет руками в файлах «Справочника» краснеет.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import * as guide from '../../../../shared/src/schemaTherapy/guide';
import { DOMAIN_HUE, MODE_GROUP_HUE, NEED_HUE } from '../../../../shared/src/theme/entityHue';
import { PAPER_HUE } from '../../../../shared/src/theme/paperHue';
import { PAPER_SHEET, sheetVars } from '../../../../shared/src/theme/paperSheet';
import { modeGuideLook, schemaGuideLook } from '../../components/therapist/guide/guideLook';
import { buildReference } from './guideReferenceModel';

const SRC = join(__dirname, '..', '..');
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');
const css = (f: string) => read(f).replace(/\/\*[\s\S]*?\*\//g, '');
const [L, C] = PAPER_SHEET.peach; // без чисел от вызывающего лист — персик
const PAGE_DEFAULT = `--h: ${PAPER_HUE.peach};`;

const SHEET_CLASS = /\.(pp-paper|gr-row--paper|gr-fold|gr-tile|gd-voice|gd-hero-art|sg-group)(?![\w-])/;
const SET_FILL = /^(var\(--sheet(-hover)?\)|none|transparent)$/;

/** Свой цвет листа мимо набора: в коде — переменные цвета руками, в CSS — они же или фон листа не из набора. */
function ownColorProblems(file: string, source: string): string[] {
  if (!file.endsWith('.css')) return [...source.matchAll(/['"]--(h|sheet(-l|-c|-hover)?)['"]/g)].map((m) => `${file}: ${m[0]}`);
  const body = source.replace(`.gd-page { ${PAGE_DEFAULT}`, '.gd-page {');
  return [...body.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, selector, decls]) => [
    ...[...decls.matchAll(/(?:^|;)\s*(--(?:h|sheet(?:-l|-c|-hover)?))\s*:/g)].map((m) => `${file}: ${selector.trim()} → ${m[1]}`),
    ...(SHEET_CLASS.test(selector) ? [...decls.matchAll(/(?:^|;)\s*background(?:-color)?\s*:\s*([^;]+)/g)] : [])
      .filter((m) => !SET_FILL.test(m[1].trim())).map((m) => `${file}: ${selector.trim()} → ${m[1].trim()}`),
  ]);
}

const code = (dir: string) => readdirSync(join(SRC, dir), { recursive: true, encoding: 'utf8' })
  .filter((f) => /\.tsx?$/.test(f) && !/\.test[.-]/.test(f)).map((f) => `${dir}/${f}`);
const GUIDE_FILES = [
  ...code('sections/guide'), ...code('components/therapist/guide'),
  ...code('components/therapist/concept').filter((f) => read(f).includes('gd-page')),
  'styles/guide-reference.css', 'styles/therapist-guide.css',
];

describe('цвет листа «Справочника» — только из набора', () => {
  it('в файлах «Справочника» своих цветов нет', () => {
    expect(GUIDE_FILES).toContain('components/therapist/concept/ConceptRecordSheet.tsx');
    expect(GUIDE_FILES.flatMap((f) => ownColorProblems(f, f.endsWith('.css') ? css(f) : read(f)))).toEqual([]);
  });

  it('красный образец: --h руками, свой фон листа, запас не из набора', () => {
    expect(ownColorProblems('a.tsx', "style={{ '--h': 45 }}")).toHaveLength(1);
    expect(ownColorProblems('a.css', '.gr-tile:hover { background: oklch(0.9 0.1 20); }')).toHaveLength(1);
    expect(ownColorProblems('a.css', '.pp-paper.gd-voice { background: var(--accent-soft); }')).toHaveLength(1);
    expect(ownColorProblems('a.css', '.gd-page { --h: 45; max-width: 1px; }')).toHaveLength(1);
  });

  it('контрольный образец: числа из sheetVars и фон из набора — чисто', () => {
    expect(ownColorProblems('a.tsx', 'style={sheetVars(tile.hue)}')).toEqual([]);
    expect(ownColorProblems('a.css', `.gd-page { ${PAGE_DEFAULT} } .gr-tile { background: var(--sheet-hover); } .gst-bar { background: var(--bg); }`)).toEqual([]);
  });
});

describe('набор, CSS и таблицы совпадают', () => {
  it('формула листа в paper.css берёт числа sheetVars; без них и без вида — персик', () => {
    const paper = css('styles/paper.css');
    expect(paper).toContain('--sheet: oklch(calc(var(--sheet-l) * var(--sheet-day) + 0.3 * (1 - var(--sheet-day))) var(--sheet-c) var(--h));');
    expect(paper).toContain(`{ --sheet-l: ${L}; --sheet-c: ${C}; }`);
    // Без тёмной строки листы остались бы светлыми под светлым текстом.
    expect(paper).toContain(':root, .light-lock { --sheet-day: 1; }');
    expect(paper).toContain('html[data-theme="dark"] { --sheet-day: 0; }');
    expect(css('styles/therapist-guide.css')).toContain(`.gd-page { ${PAGE_DEFAULT}`);
  });

  it('sheetVars отдаёт числа своего имени; у двух имён один оттенок не стоит', () => {
    const names = Object.keys(PAPER_HUE) as (keyof typeof PAPER_HUE)[];
    expect(new Set(Object.values(PAPER_HUE)).size).toBe(names.length);
    for (const n of names) expect(sheetVars(PAPER_HUE[n]), n).toEqual({ '--h': PAPER_HUE[n], '--sheet-l': PAPER_SHEET[n][0], '--sheet-c': PAPER_SHEET[n][1] });
  });

  const names = (table: Record<string, number>) => Object.fromEntries(Object.entries(table)
    .map(([key, hue]) => [key, Object.entries(PAPER_HUE).find(([, h]) => h === hue)?.[0]]));

  it('таблицы домена, группы режимов и потребности — оттенки набора по именам', () => {
    expect(names(DOMAIN_HUE)).toEqual({ rejection: 'clay', autonomy: 'straw', limits: 'sage', other_directed: 'sky', vigilance: 'plum' });
    expect(names(MODE_GROUP_HUE)).toEqual({ child: 'clay', critic: 'plum', coping_surrender: 'straw', coping_avoidance: 'sky', coping_overcompensation: 'teal', healthy: 'moss' });
    expect(names(NEED_HUE)).toEqual({ attachment: 'clay', autonomy: 'straw', limits: 'sage', expression: 'sky', play: 'plum' });
  });

  it('режим и схема: строка (в группе и в поиске) и лист того же цвета, что карточка группы — и неофициальные', () => {
    const { modes, schemas } = buildReference(guide, (ty: string) => ty);
    const look = (i: { kind: string; id: string }) => (i.kind === 'mode' ? modeGuideLook(i.id) : schemaGuideLook(i.id));
    const off = [...modes, ...schemas].flatMap((g) => g.items.filter((i) => i.hue !== g.look.hue || look(i)?.hue !== g.look.hue).map((i) => i.id));
    expect([modes, schemas].map((tab) => tab.some((g) => g.key === 'proposed'))).toEqual([true, true]);
    expect(off).toEqual([]);
  });
});
