// Тест гейта check-style-book.mjs: значения вне Книги стиля краснят, исключения Книги
// гасят своё и не гасят похожее, --update только опускает планку. Оба исхода по категориям.
import { readFileSync } from 'fs';
import { join } from 'path';
import { cleanupTmp, runGate } from './gate-sandbox';
import { loadRegexList } from './pattern-loader';

const GATE = 'check-style-book.mjs';
const BOOK = 'shared/src/theme/style-book.json';
const BASELINE = 'scripts/style-book-baseline.json';
const book = readFileSync(join(process.cwd(), BOOK), 'utf8');

type Counts = Record<string, Record<string, number>>;
type Files = Record<string, string>;

const gate = (files: Files, args: string[] = []) =>
  runGate(GATE, { [BOOK]: book, ...files }, { args, keepTmp: true });

/** Записанный `--update` бейслайн и код выхода. */
function update(files: Files) {
  const res = gate(files, ['--update']);
  const counts = JSON.parse(
    readFileSync(join(res.tmp, BASELINE), 'utf8'),
  ) as Counts;
  cleanupTmp(res.tmp);
  return { ...res, counts };
}

function check(files: Files, baseline: object = {}) {
  const res = gate({ ...files, [BASELINE]: JSON.stringify(baseline) });
  cleanupTmp(res.tmp);
  return res;
}

/** Каждый образец — свой файл: один прогон, счёт по файлам. */
function countCases(
  category: string,
  ext: 'css' | 'tsx' | 'ts',
  cases: string[],
  path = (i: number) => `webapp/src/k${i}.${ext}`,
) {
  const files = Object.fromEntries(
    cases.map((c, i) => [
      path(i),
      ext === 'css' && !c.startsWith('@') ? `.x { ${c}; }\n` : `${c}\n`,
    ]),
  );
  const { counts } = update(files);
  return cases.map((_c, i) => counts[category][path(i)] ?? 0);
}

type Table = {
  category: string;
  ext: 'css' | 'tsx' | 'ts';
  bad: string[];
  good: string[];
};

const TABLES: Table[] = [
  {
    category: 'radius',
    ext: 'css',
    bad: [
      'border-radius: 12px',
      'border-radius: 16px',
      'border-radius: var(--r-12)',
      'border-top-left-radius: var(--r-lg)',
      'border-radius: 0 0 1rem 1rem',
      'border-radius: 40%',
    ],
    good: [
      'border-radius: 0',
      'border-radius: 50%',
      'border-radius: var(--r-16) var(--r-16) 0 0',
      'border-radius: var(--r-pill) / var(--r-8)',
      'border-radius: calc(var(--r-16) - 2px)',
      'border-radius: var(--card-corner)',
      'border-radius: inherit',
    ],
  },
  {
    category: 'radius',
    ext: 'tsx',
    bad: [
      '<p style={{ borderRadius: 12 }} />',
      "const s = { borderTopLeftRadius: '8px' };",
      '<Skeleton radius={16} />',
      "<p style={{ borderRadius: a ? 'var(--r-16)' : 9 }} />",
    ],
    good: [
      "<p style={{ borderRadius: '50%' }} />",
      '<p style={{ borderRadius: r }} />',
      '<Skeleton radius="var(--r-16)" />',
      'interface P { borderRadius: number }',
      '// borderRadius: 12',
    ],
  },
  {
    category: 'shadow',
    ext: 'css',
    bad: [
      'box-shadow: 0 2px 4px var(--bg)',
      'box-shadow: 0 0 0 1px var(--panel-line)',
      'box-shadow: 0 0 0 1px var(--line)',
      'box-shadow: var(--shadow-2)',
      'box-shadow: var(--shadow-float), 0 0 8px var(--accent)',
      '@keyframes p { to { box-shadow: 0 1px 2px var(--line); } }',
    ],
    good: [
      'box-shadow: none',
      'box-shadow: var(--shadow-side)',
      'box-shadow: 0 0 0 2px var(--bg)',
      'box-shadow: inset 0 0 0 1px var(--accent), var(--shadow-nav)',
      'box-shadow: 0 0 0 2px var(--accent-red)',
      'box-shadow: inherit',
    ],
  },
  {
    category: 'shadow',
    ext: 'tsx',
    bad: ["<p style={{ boxShadow: '0 1px 2px var(--line)' }} />"],
    good: [
      "<p style={{ boxShadow: 'none' }} />",
      '<p style={{ boxShadow: shadow }} />',
    ],
  },
  {
    category: 'spacing',
    ext: 'css',
    bad: [
      'padding: 10px',
      'margin: 0 auto 0.625rem',
      'gap: var(--space-10)',
      'row-gap: 6px',
      'margin-inline-start: 14px',
    ],
    good: [
      'padding: 8px 16px',
      'margin: -6px auto 0',
      'gap: 1.5rem',
      'padding: calc(10px + env(safe-area-inset-bottom))',
      'margin: 2em 5%',
      'gap: var(--fit-room)',
      'padding: 0 var(--space-48)',
      'scroll-margin-top: 10px',
    ],
  },
  {
    category: 'spacing',
    ext: 'tsx',
    bad: [
      '<p style={{ padding: 10 }} />',
      "const s = { marginTop: '6px' };",
      '<p style={{ gap: big ? 8 : 14 }} />',
      'const s = {\n  padding: big\n    ? 10\n    : 16,\n};',
      'const s = {\n  padding: big ?\n    16 :\n    10,\n};',
      'const s = {\n  margin: a &&\n    b\n    ? 8\n    : 6,\n};',
    ],
    good: [
      '<p style={{ padding: 16 }} />',
      "<p style={{ margin: '0 auto' }} />",
      '<p style={{ padding: pad }} />',
      '<p style={{ margin: -4 }} />',
      '<p style={{ gap: `${n}px 8px` }} />',
      'const s = {\n  padding: big\n    ? 16\n    : 8,\n  color: tone,\n};',
      'const s = {\n  gap: 8\n};\nconst t = [10];',
    ],
  },
  {
    category: 'width',
    ext: 'css',
    bad: [
      'max-width: 560px',
      'max-width: 65ch',
      'max-width: 90%',
      '@media (max-width: 640px) { .x { color: inherit; } }',
      '@media (max-height: 700px) { .x { color: inherit; } }',
      '@media (width < 700px) { .x { color: inherit; } }',
      '@media (max-width: 40rem) { .x { color: inherit; } }',
    ],
    good: [
      'max-width: 100%',
      'max-width: none',
      'max-width: var(--sheet-col)',
      'max-width: min(100%, var(--measure))',
      'max-width: calc(100% - 32px)',
      'max-width: var(--fit-width)',
      'width: 320px',
      '@media (max-width: 767.98px) { .x { color: inherit; } }',
      '@media (min-width: 1024px) and (min-height: 501px) { .x { color: inherit; } }',
      '@container (max-width: 640px) { .x { color: inherit; } }',
    ],
  },
  {
    category: 'width',
    ext: 'tsx',
    bad: [
      '<p style={{ maxWidth: 420 }} />',
      "<p style={{ maxWidth: '62ch' }} />",
      'const s = {\n  maxWidth: wide\n    ? 420\n    : 300,\n};',
    ],
    good: [
      "<p style={{ maxWidth: '100%' }} />",
      "<p style={{ maxWidth: 'var(--dialog-max)' }} />",
      "const s = {\n  maxWidth: wide\n    ? 'var(--page-max)'\n    : '100%',\n};",
    ],
  },
  {
    category: 'hue',
    ext: 'css',
    bad: ['--h: 240', '--tint: var(--h, 240)'],
    good: ['--h: var(--tone)', '--h2: 40'],
  },
  {
    category: 'hue',
    ext: 'tsx',
    bad: [
      "<p style={{ '--h': 240 }} />",
      "const s = { ['--h' as string]: 240 };",
      '<A hue={90} />',
      'const look = { hue: 4 };',
      '<p style={hueStyle(tone)} />',
    ],
    good: [
      '<A hue={hue} />',
      'interface P { hue: number }',
      'export function hueStyle(hue: number) {}',
      "<p style={{ '--h': look.hue }} />",
    ],
  },
  {
    category: 'color',
    ext: 'css',
    bad: [
      'color: #fff',
      'background: rgba(0, 0, 0, 0.2)',
      'background: oklch(0.9 0.04 var(--h))',
      'border: 1px solid hsl(0 50% 50%)',
      'color: white',
      'color: var(--text-faint)',
      'background: var(--paper-tint)',
      'width: var(--progress-2)',
      'color: var(--c-rose)',
      '--mine: #fff',
    ],
    good: [
      'color: var(--text)',
      'color: transparent',
      'color: currentColor',
      'background: rgba(var(--fg-rgb), 0.18)',
      'background: oklch(calc(var(--l) * 1) var(--c) var(--h))',
      'background: oklch(from var(--accent) 0.5 c h)',
      'border-color: var(--paper-tint)',
      'white-space: nowrap',
      'color: var(--on-white)',
      'mask-image: linear-gradient(#000, transparent)',
      '-webkit-mask: linear-gradient(white, black)',
      'content: "black"',
      'background: url(#abc)',
      'color: #4285F4',
      'box-shadow: 0 0 0 1px #000',
    ],
  },
  {
    category: 'color',
    ext: 'tsx',
    bad: [
      "<p style={{ color: '#fff' }} />",
      "<p style={{ color: 'white' }} />",
      '<path fill="black" />',
      "const C = ['#111'];",
      "const s = { color: 'var(--panel)' };",
      "const s = { background: 'var(--panel-2)' };",
      "const s = { border: '1px solid rgba(255,255,255,0.7)' };",
      "function fade() { return '#000'; }",
      'function CriticMask() {\n  return <path fill="#fff" />;\n}',
      "function CoverMask() {\n  return { color: '#fff' };\n}",
      'function fadeMask() {\n  return \'none\';\n}\nexport default function Page() {\n  return <path fill="#fff" />;\n}',
      "const fadeMask = 'none';\nlet tone = '#000';",
    ],
    good: [
      "<p style={{ color: 'var(--text)' }} />",
      "<p style={{ boxShadow: '0 0 0 1px #000' }} />",
      "<p style={{ maskImage: 'linear-gradient(#000, transparent)' }} />",
      "function edgeFadeMask() { return '#000'; }",
      "export function dayStripMask(\n  px = 32,\n): string {\n\n  const to = '#000';\n  return `linear-gradient(${to}, transparent)`;\n}",
      "const t = { title: 'white' };",
      '<a href="#faq">&#160;</a>',
      "const s = { borderColor: 'var(--paper-tint)' };",
    ],
  },
];

describe('check-style-book.mjs', () => {
  // Разбор — style-book-parse-rules.mjs и gate-read-value.mjs, попадания — style-book-hits-rules.mjs,
  // размеры — style-book-size-rules.mjs, цвет и оттенок — style-book-color-rules.mjs.
  describe.each(TABLES)('$category ($ext)', ({ category, ext, bad, good }) => {
    let counts: number[] = [];
    beforeAll(() => {
      counts = countCases(category, ext, [...bad, ...good]);
    });

    it.each(bad.map((c, i) => [c, i] as const))('красный: %s', (_c, i) => {
      expect(counts[i]).toBe(1);
    });

    it.each(good.map((c, i) => [c, bad.length + i] as const))(
      'контроль: %s',
      (_c, i) => {
        expect(counts[i]).toBe(0);
      },
    );
  });

  it('style-book-hits-rules.mjs и gate-read-value.mjs: одно объявление — одно попадание', () => {
    expect(
      countCases('color', 'tsx', [
        "const s = { background: 'linear-gradient(#111, #222)' };",
        "const s = { color: '#111', background: '#222' };",
      ]),
    ).toEqual([1, 2]);
  });

  it('style-book-parse-rules.mjs читает index.css — палитра: объявление токена законно, обычное свойство и чужой файл — нет', () => {
    const index = 'webapp/src/index.css';
    const { counts } = update({
      [index]: ':root { --x: #fff; }\n.a { color: #fff; }\n',
    });
    expect(counts.color).toEqual({ [index]: 1 });
  });

  it('style-book-color-rules.mjs, ds: класс без CSS — красный; существующий, шаблон и селектор — нет', () => {
    const { counts } = update({
      'shared/src/a.css': '.ds-btn { color: inherit; }\n',
      'webapp/src/bad.tsx': '<b className="ds-btn ds-btn--primary" />;\n',
      'webapp/src/good.tsx': [
        "import x from './ds-thing';",
        '<b className={`ds-btn ds-btn--${kind}`} />;',
        "document.querySelector('.ds-nope');",
      ].join('\n'),
    });
    expect(counts.ds).toEqual({ 'webapp/src/bad.tsx': 1 });
  });

  it('«Справочник»: оттенок и --c-* вне гейта, соседний каталог — нет', () => {
    const tsx =
      "const s = { '--h': 40 };\nconst c = { color: 'var(--c-rose)' };\n";
    const { counts } = update({
      'webapp/src/sections/guide/A.tsx': tsx,
      'webapp/src/sections/guides/A.tsx': tsx,
    });
    expect(counts.hue).toEqual({ 'webapp/src/sections/guides/A.tsx': 1 });
    expect(counts.color).toEqual({ 'webapp/src/sections/guides/A.tsx': 1 });
  });

  it('shared/src/theme задаёт оттенок, цвет там всё равно считается', () => {
    const file = 'shared/src/theme/look.ts';
    const { counts } = update({
      [file]: "export const a = { hue: 4, color: '#123456' };\n",
    });
    expect(counts.hue).toEqual({});
    expect(counts.color).toEqual({ [file]: 1 });
  });

  describe('исключения Книги', () => {
    const style = 'webapp/src/styles';
    it.each([
      [
        'E5 своя среда',
        'path-print.css',
        '.prt-sheet',
        'spacing',
        'padding: 5px',
        0,
      ],
      [
        'E5 похожий селектор',
        'path-print.css',
        '.prt-sheet-x',
        'spacing',
        'padding: 5px',
        1,
      ],
      [
        'E5 чужой файл',
        'other.css',
        '.prt-sheet',
        'spacing',
        'padding: 5px',
        1,
      ],
      [
        'E7 радиус',
        'modemap-paper.css',
        '.mm2-n--origin > .mm2-n-face',
        'radius',
        'border-radius: 3px',
        0,
      ],
      [
        'E7 другая категория',
        'modemap-paper.css',
        '.mm2-n--origin > .mm2-n-face',
        'spacing',
        'padding: 3px',
        1,
      ],
      ['E8 цвет', 'paper.css', '.p', 'color', '--sheet: #fff', 0],
      ['E8 похожее имя', 'paper.css', '.p', 'color', '--sheet-wide: #fff', 1],
      [
        'E4 геометрия',
        'sheet-modemap.css',
        '.mm2-canvas',
        'width',
        'max-width: 900px',
        0,
      ],
      [
        'E4 геометрия не цвет',
        'sheet-modemap.css',
        '.mm2-canvas',
        'color',
        'color: #fff',
        1,
      ],
      [
        'E10 отступы',
        'client-today.css',
        '.t',
        'spacing',
        '--fit-size: 1px; padding: 5px var(--fit-size)',
        0,
      ],
      [
        'E3 «кегль» ничего не гасит',
        'product-landing.css',
        '.pl2-h1',
        'spacing',
        'padding: 5px',
        1,
      ],
    ])('%s', (_n, file, selector, category, decl, expected) => {
      const path = `${style}/${file}`;
      const { counts } = update({ [path]: `${selector} { ${decl}; }\n` });
      expect(counts[category][path] ?? 0).toBe(expected);
    });

    it('E9: бренд по значению, соседний оттенок — нет', () => {
      expect(
        countCases('color', 'css', ['color: #2AABEE', 'color: #2AABEF']),
      ).toEqual([0, 1]);
    });
  });

  describe('вне гейта (размеры — style-book-size-rules.mjs)', () => {
    // Сам список scripts/style-book-scope-rules.mjs: оба исхода.
    it.each([
      ['webapp/src/styles/plaque-form.css', true],
      ['webapp/src/pages/landing/PlaqueShell.tsx', true],
      ['webapp/src/pages/landing/BookingForm.tsx', true],
      ['webapp/src/pages/links/LinkRow.tsx', true],
      ['webapp/src/pages/LandingPage.tsx', true],
      ['webapp/src/pages/ReviewsPage.tsx', true],
      ['shared/src/share/kit/ink.ts', true],
      ['webapp/src/worksheets/pdf/theme.ts', true],
      ['webapp/src/a.test.tsx', true],
      ['webapp/src/a.d.ts', true],
      ['webapp/src/test-support/css.ts', true],
      ['webapp/src/pages/ProductLandingPage.tsx', false],
      ['webapp/src/pages/landing/ProductHero.tsx', false],
      ['webapp/src/components/BookingPicker.tsx', false],
      ['webapp/src/worksheets/blank.ts', false],
      ['shared/src/share/cards/dayCard.ts', true],
      ['shared/src/share/ShareTwoOptions.tsx', false],
      ['shared/src/share/useShareCard.ts', false],
      ['shared/src/theme/tokens.css', false],
    ])('EXCLUDED: %s — %s', (file, out) => {
      const list = loadRegexList('style-book-scope-rules.mjs', 'EXCLUDED');
      expect(list.some((r) => new RegExp(r.source, r.flags).test(file))).toBe(
        out,
      );
    });

    it('правило .pq-* в общем файле пропущено, смешанный список — нет', () => {
      expect(
        countCases('spacing', 'css', [
          '@media screen { .pq-row { padding: 10px } }',
          '@media screen { .pq-row, .x { padding: 10px } }',
        ]),
      ).toEqual([0, 1]);
    });
  });

  describe('храповик', () => {
    const a = 'webapp/src/a.css';
    const one = '.x { padding: 10px; }\n';
    const two = `${one}.y { padding: 6px; }\n`;

    it('долг в бейслайне — зелёный', () => {
      expect(check({ [a]: one }, { spacing: { [a]: 1 } }).status).toBe(0);
    });

    it('рост и новый файл — красный с подсказкой из Книги', () => {
      const res = check(
        { [a]: two, 'webapp/src/b.css': one },
        { spacing: { [a]: 1 } },
      );
      expect(res.status).toBe(1);
      expect(res.stderr).toContain(`[spacing] ${a}: 2 (допустимо 1)`);
      expect(res.stderr).toContain('[spacing] webapp/src/b.css: 1');
      expect(res.stderr).toContain('--space-12');
    });

    it.each([
      ['radius', 'border-radius: 3px', '--r-16'],
      ['shadow', 'box-shadow: 0 1px 2px var(--line)', '--shadow-float'],
      ['width', 'max-width: 3px', '--sheet-col'],
      ['hue', '--h: 1', 'PAPER_HUE'],
      ['color', 'color: var(--panel-3)', '--accent-soft'],
    ])(
      'style-book-help-rules.mjs: подсказка %s называет замену',
      (_c, decl, expected) => {
        expect(check({ [a]: `.x { ${decl}; }\n` }).stderr).toContain(expected);
      },
    );

    it('без бейслайна — красный; --update его создаёт', () => {
      const res = gate({ [a]: one });
      cleanupTmp(res.tmp);
      expect(res.status).toBe(1);
      expect(update({ [a]: one }).counts.spacing).toEqual({ [a]: 1 });
    });

    it('--update опускает и убирает нули', () => {
      const res = update({
        [a]: one,
        [BASELINE]: JSON.stringify({ spacing: { [a]: 3, 'gone.css': 2 } }),
      });
      expect(res.status).toBe(0);
      expect(res.counts.spacing).toEqual({ [a]: 1 });
    });

    it('--update не поднимает планку и не берёт новый файл', () => {
      const res = update({
        [a]: two,
        'webapp/src/b.css': one,
        [BASELINE]: JSON.stringify({ spacing: { [a]: 1 } }),
      });
      expect(res.status).toBe(1);
      expect(res.counts.spacing).toEqual({ [a]: 1 });
    });

    it('--verbose печатает только названную категорию', () => {
      const res = gate(
        { [a]: '.x { padding: 10px; color: #fff; }\n', [BASELINE]: '{}' },
        ['--verbose', 'color'],
      );
      cleanupTmp(res.tmp);
      expect(res.stdout).toContain(`[color] ${a}`);
      expect(res.stdout).not.toContain('[spacing]');
    });
  });
});
