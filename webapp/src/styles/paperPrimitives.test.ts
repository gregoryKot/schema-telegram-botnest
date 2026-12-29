// @vitest-environment node
// Глобальные правки примитивов и стили заготовок редизайна 2026-11 (b03, docs/archive/APP_2026-11.md).
// CSS в jsdom не исполняется — сверяем исходники (приём dsPrimitives.test.ts):
//  • тумблер — мох палитры, не ярко-зелёный --ok; неактивная залитая — контур без заливки, а не
//    терракота на 50% («розовая и будто активная»); текстовая простаивающая бледнее активной, занятая
//    (aria-busy) читается статусом; выбранный чип — бумага --h с кромкой тона;
//  • строка-переход со знаком слева — три колонки везде (одно правило в paper.css, paperRow.test.ts);
//  • подложка диалога — тёплый тон из токенов; «тихое» окно гасит кольцо автофокуса;
//  • paper-app.css: только токены, без размытия и фильтров, мелкий текст на цветной бумаге не
//    --text-faint (на ней ниже 4.5:1), правила против ds-* — на два класса (не полагаться на
//    порядок в сборке; место файла в каскаде — cascadePairs.test.ts).
import { toPx } from '../utils/cssPx.test-helpers';
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseRules, type Rule } from './cssRules.test-helpers';
import { contrastRatio, extractBlock, hexToRgb, resolveToken } from '../test-support/cssContrast';

const read = (name: string) => toPx(readFileSync(join(__dirname, name), 'utf8'));
const rules = (name: string): Rule[] => parseRules(read(name));
/** Объявления правил вне @media (у :hover — в блоке мыши), где в списке селекторов стоит ровно `sel`. */
const decls = (rs: Rule[], sel: string) => rs.filter((r) => r.media === (sel.includes(':hover') ? HOVER : '') && r.selectors.includes(sel)).map((r) => r.body).join(';');

const HOVER = '@media (hover: hover) and (pointer: fine)';
const cabinet = rules('cabinet.css');
const dialogs = rules('dialogs.css');
const buttons = rules('ds-buttons.css');
const paperApp = read('paper-app.css');
const paperRules = rules('paper-app.css');

describe('глобальные правки примитивов (cabinet.css)', () => {
  // Стиль «3 · Яркий»: отмеченное и прогресс — акцентом (--progress объявлен в paper.css), не мхом.
  it('включённый тумблер — цвет прогресса (акцент), не --ok', () => {
    const on = decls(cabinet, '.ds-switch[aria-checked="true"]');
    expect(on).toContain('var(--progress)');
    expect(read('paper.css')).toContain('--progress: var(--accent)');
    expect(on).not.toContain('--ok');
  });

  it('неактивная залитая — тихая пилюля без рамки, приглушённый текст, без прозрачности; наведение её не красит', () => {
    const off = decls(cabinet, '.ds-btn:disabled');
    expect(off).toContain('background: var(--btn-off-bg)');
    expect(off).toContain('box-shadow: none');
    expect(off).toContain('color: var(--text-muted)');
    expect(off).not.toMatch(/line-strong|border/);
    expect(off).not.toMatch(/opacity|--paper-sunk/);
    expect(decls(cabinet, '.ds-btn:disabled:hover')).toBe(off);
  });

  it('неактивные текстовая и знак (--secondary, --icon) не наследуют контур залитой', () => {
    for (const v of ['secondary', 'icon']) {
      const off = decls(cabinet, `.ds-btn.ds-btn--${v}:disabled`);
      expect(off, v).not.toContain('--paper-sunk');
      expect(off, v).toContain(v === 'icon' ? 'background: transparent' : 'background: var(--btn-off-bg)');
      expect(off, v).toContain('box-shadow: none');
      expect(decls(cabinet, `.ds-btn.ds-btn--${v}:disabled:hover`), v).toBe(off);
    }
  });

  const prop = (d: string, p: string) => d.match(new RegExp(`(?:^|;)\\s*${p}:\\s*([^;]+)`))?.[1].trim();
  const active = decls(cabinet, '.ds-btn--secondary');
  const idle = decls(cabinet, '.ds-btn.ds-btn--secondary:disabled');

  it('простаивающая неактивная текстовая не похожа на активную: другая заливка и бледнее подпись', () => {
    expect(prop(idle, 'color')).not.toBe(prop(active, 'color'));
    expect(prop(idle, 'color')).toBe('var(--text-muted)');
    expect(prop(idle, 'background')).not.toBe(prop(active, 'background'));
  });

  it('занятая текстовая (aria-busy) — читаемый статус «Загружаю…» (≥4.5:1 к своей пилюле), не призрачная', () => {
    const busy = ".ds-btn.ds-btn--secondary:disabled[aria-busy='true']";
    const color = prop(decls(cabinet, busy), 'color') ?? prop(idle, 'color')!;
    const light = extractBlock(toPx(read('../index.css')), ':root, html[data-theme="light"]');
    const rgb = (v: string) => hexToRgb(resolveToken(light, v.slice(4, -1)));
    expect(contrastRatio(rgb(color), rgb(prop(idle, 'background')!))).toBeGreaterThanOrEqual(4.5);
    expect(decls(cabinet, `${busy}:hover`) || decls(cabinet, '.ds-btn.ds-btn--secondary:disabled:hover')).toBe(decls(cabinet, busy) || idle);
    expect(decls(cabinet, ".ds-btn:disabled[aria-busy='true']")).toContain('cursor: progress');
    expect(decls(cabinet, '.ds-btn.ds-btn--icon:disabled')).toContain('color: var(--text-ghost)');
  });

  it('на акцентной карточке текстовая светлая (--on-accent); неактивная и под мышью остаётся на той же пилюле', () => {
    const on = decls(cabinet, '.ds-card--accent .ds-btn.ds-btn--secondary');
    expect(prop(on, 'color')).toBe('var(--on-accent)');
    const off = decls(cabinet, '.ds-card--accent .ds-btn.ds-btn--secondary:disabled');
    expect(prop(off, 'color')).toMatch(/^color-mix\(in srgb, var\(--on-accent\) \d+%, transparent\)$/);
    // без своей заливки выигрывает серая --btn-off-bg общего неактивного :hover — светлая подпись на светлом
    expect(prop(off, 'background')).toBe(prop(on, 'background'));
    expect(decls(cabinet, '.ds-card--accent .ds-btn.ds-btn--secondary:disabled:hover')).toBe(off);
  });

  it('своя заливка у .ds-btn.x — с :not(:disabled) или с парой .ds-btn.x:disabled: исход не решает порядок файлов', () => {
    // .ds-btn:disabled (0,2,0) той же специфичности, что .ds-btn.x: без пары неактивная «← Назад»
    // была прозрачной только потому, что sheet-exercises.css стоял в сборке позже cabinet.css
    const all = readdirSync(__dirname).filter((n) => n.endsWith('.css')).flatMap((n) => rules(n).map((r) => ({ ...r, f: n })));
    const setsBg = (body: string) => /(^|;)\s*background(-color)?\s*:/.test(body);
    const classes = (sel: string) => new Set(sel.match(/\.[\w-]+/g) ?? []);
    const bad: string[] = [];
    for (const r of all.filter((x) => setsBg(x.body))) {
      for (const sel of r.selectors) {
        if (!/^\.ds-btn\.[\w-]+/.test(sel) || /:disabled|:hover|:active|:focus/.test(sel)) continue;
        const need = classes(sel);
        const paired = all.some((x) => setsBg(x.body) && x.selectors.some((t) =>
          /:disabled/.test(t) && !/:not\(:disabled\)/.test(t) && [...need].every((c) => classes(t).has(c))));
        if (!paired) bad.push(`${r.f}: ${sel}`);
      }
    }
    expect(bad).toEqual([]);
  });

  it('выбранный чип — лаванда с акцентной кромкой, текст основным цветом', () => {
    const on = decls(cabinet, '.ds-chip--toggle.is-on');
    expect(on).toContain('background: var(--accent-soft)');
    // кромка акцентом: состояние держится не одной жирностью (WCAG 1.4.11, к фону ≥3:1)
    expect(on).toContain('border-color: var(--accent)');
    expect(on).toContain('color: var(--text)');
    expect(on).toContain('font-weight: 600');
  });
});

describe('диалоги (dialogs.css)', () => {
  it('подложка — тёплый тон из токенов (текст с долей акцента), без серо-оливкового --fg-rgb', () => {
    const bg = decls(dialogs, '.sk-dialog-backdrop');
    expect(bg).toContain('var(--scrim)');
    const scrim = /--scrim:\s*([^;]+);/.exec(read('../index.css'))?.[1] ?? '';
    expect(scrim).toMatch(/color-mix\(in srgb, color-mix\(in srgb, var\(--accent\) \d+%, var\(--text\)\) \d+%, transparent\)/);
    expect(scrim).not.toContain('--fg-rgb');
  });

  it('коробка окна и палитры — лист с контуром --line (.ds-card), без тени-подложки', () => {
    const box = decls(dialogs, '.sk-dialog-box');
    expect(box).not.toMatch(/box-shadow/);
    expect(decls(rules('command-palette.css'), '.cmd-panel')).not.toMatch(/box-shadow|border: 0/);
    const modal = [...read('../index.css').matchAll(/\.sheet-modal-box \{([^}]*)\}/g)].map((m) => m[1]).join('');
    expect(modal).toContain('border: 1px solid var(--line)');
    expect(modal).not.toMatch(/box-shadow/);
  });

  it('«тихое» окно и лист (useQuietFocus) гасят кольцо и у кнопок внутри, и у себя — правило в index.css', () => {
    const index = rules('../index.css');
    expect(decls(index, "[data-focus='quiet'] :focus-visible")).toContain('outline: none');
    expect(decls(index, "[data-focus='quiet']:focus-visible")).toContain('outline: none');
  });

  it('опасная и белая кнопки: заливка только у активной, неактивная — как все', () => {
    for (const [mod, fill] of [['danger', '--accent-red'], ['on-accent', '--on-accent']]) {
      expect(decls(buttons, `.ds-btn.ds-btn--${mod}:not(:disabled)`)).toContain(`background: var(${fill})`);
      expect(decls(buttons, `.ds-btn.ds-btn--${mod}`)).toBe('');
    }
  });

  it('фокус белой кнопки виден и на фиолетовом поле, и на плитке: кольцо двойное', () => {
    const ring = decls(buttons, '.ds-btn.ds-btn--on-accent:focus-visible');
    expect(ring).toMatch(/outline: 2px solid var\(--on-accent\)/);
    expect(ring).toMatch(/box-shadow: 0 0 0 4px var\(--accent\)/);
  });

  it('своих копий опасной кнопки в стилях нет', () => {
    const files = readdirSync(__dirname).filter((f) => f.endsWith('.css'));
    expect(files.filter((f) => /(sk|st)-btn-danger/.test(read(f)))).toEqual([]);
  });
});

describe('paper-app.css — стили заготовок', () => {
  const src = paperApp.replace(/\/\*[\s\S]*?\*\//g, '');

  it('цвета — только токены и oklch по --h: без hex и rgb', () => {
    expect(src).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
    const all = src.match(/oklch\(/g) ?? [];
    // Сдвинутый слой — светлота и хрома одним свойством (--pa-layer-lc), оттенок — тот же --h.
    const byHue = src.match(/oklch\((?:[\d.]+ [\d.]+|var\(--pa-layer-lc\)) var\(--h\)\)/g) ?? [];
    expect(all.length).toBeGreaterThan(0);
    expect(byHue.length).toBe(all.length);
  });

  it('без размытия, фильтров и бесконечных анимаций (PWA, check-render-poison)', () => {
    expect(src).not.toMatch(/backdrop-filter|filter\s*:|blur\(|infinite/);
  });

  it('мелкий текст на цветной бумаге — не --text-faint', () => {
    const onPaper = paperRules.filter((r) => r.selectors.some((s) => /\.pa-(sheet|done|alert)/.test(s)));
    for (const r of onPaper) expect(r.body, r.selectors.join(', ')).not.toMatch(/(^|[;\s])color:\s*var\(--text-faint\)/);
  });

  it('правило, которое спорит с примитивом ds-*, — на два класса, а не на порядок в сборке', () => {
    for (const r of paperRules) {
      for (const s of r.selectors) {
        if (/\.ds-(btn|link|chip)\b/.test(s) && !/\s/.test(s)) expect(s, s).toMatch(/^\.ds-(btn|link|chip)\.pa-/);
      }
    }
  });

  // Лист-герой не съедает первый экран потока (принцип 5: на 390 до первого поля — шапка и лист).
  // Разметку CSS jsdom не считает — сверяем правила; замер на стенде — с первым экраном-потребителем.
  const narrow = src.match(/@container pa-sheet \(max-width: 440px\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
  const px = (block: string, sel: RegExp) => Number(block.match(sel)?.[1]);

  it('узкий лист (≤440): картинка — в углу на строке надписи, заголовок и подпись на всю ширину', () => {
    expect(narrow).toMatch(/\.pa-sheet:not\(\.pa-sheet--plain\) > \.pa-sheet-body \{ display: contents; \}/);
    expect(narrow).toMatch(/\.pa-sheet:not\(\.pa-sheet--plain\) > \.pa-sheet-art \{[^}]*grid-row: 1;/);
    expect(narrow).toMatch(/:not\(\.pa-sheet-label\) \{ grid-column: 1 \/ -1;/);
  });

  it('узкий лист: знак 72 (compact и полоса — 56), своя сцена с данными — крупнее знака, а не 48 в колонке', () => {
    // на 48–60 тень-вырезка не видна, лист — пастельная карточка с иконкой (ревью волны 0, круг 2)
    expect(px(narrow, /\.pa-sheet\[data-sign\] > \.pa-sheet-art \{ width: (\d+)px/)).toBe(72);
    expect(px(narrow, /\.pa-sheet--compact\[data-sign\] > \.pa-sheet-art[^{]*\{ width: (\d+)px/)).toBe(56);
    const scene = px(narrow, /\.pa-sheet\.pa-sheet--scene > \.pa-sheet-art \{ width: (\d+)px/);
    expect(scene).toBeGreaterThanOrEqual(84);
    expect(scene).toBeLessThanOrEqual(96);
    expect(px(narrow, /\.pa-sheet--compact\.pa-sheet--scene > \.pa-sheet-art[^{]*\{ width: (\d+)px/)).toBeGreaterThan(56);
  });

  it('ширину картинки задаёт только слот: правил «> .scn» с шириной у листа нет (svg во flex-слоте их не слушал)', () => {
    const sheetRules = paperRules.filter((r) => r.selectors.some((x) => /\.pa-(sheet|spread)/.test(x)));
    for (const r of sheetRules) for (const x of r.selectors) expect(x, x).not.toMatch(/>\s*\.scn\b/);
  });

  it('подпись листа не обрезается нигде: ни в compact, ни в полосе разворота уже 1024 (ответ «откуда и зачем»)', () => {
    // полоса — первый экран потока; обрезка в две строки с многоточием прятала объяснение без
    // способа раскрыть его (frontend-visual.md: объяснение не прячется за медиавыражение)
    expect(src).not.toMatch(/line-clamp/);
    const strip = decls(paperRules, '.pa-spread-side .pa-sheet-sub');
    expect(strip).not.toMatch(/overflow:\s*hidden|display:\s*-webkit-box/);
    expect(decls(paperRules, '.pa-sheet--compact .pa-sheet-sub')).toBe(strip);
  });

  it('заголовок листа один — page (без ступеней compact и разворота), в окне — section; колонка ≥1024 — своим контейнером', () => {
    expect(src).toMatch(/\.pa-sheet-title \{[^}]*font: var\(--type-page\);/);
    expect(src).not.toMatch(/(--compact|pa-spread-side)[^{}]*\.pa-sheet-title/);
    expect(src).toMatch(/\.pa-sheet--window \.pa-sheet-title[^{]*\{ font: var\(--type-section\); \}/);
    expect(src).toMatch(/\.pa-spread-side \.pa-sheet \{\s*container-name: pa-spread-sheet;/);
  });

  it('полоса на планшете (лист ≥720) — знак крупнее 64: не мёртвая середина баннера', () => {
    const wide = src.match(/@container pa-sheet \(min-width: 720px\) \{([\s\S]*?)\n\}/)?.[1] ?? '';
    const strip = px(wide, /\.pa-sheet--compact \.pa-sheet-art, \.pa-spread-side \.pa-sheet-art \{ width: (\d+)px/);
    expect(strip).toBeGreaterThanOrEqual(96);
    expect(strip).toBeLessThanOrEqual(120);
  });

  it('знак в колонке разворота — по левому краю текста: поле холста знака снято сдвигом назад', () => {
    const column = src.slice(src.indexOf('container-name: pa-spread-sheet'));
    expect(column).toMatch(/\.pa-spread-side \.pa-sheet\[data-sign\] > \.pa-sheet-art \{ margin-left: -\d+px; \}/);
  });

  it('вариант мотива — пропом мотива, а не селектором внутрь svg знака', () => {
    // .pa-outcome-card[data-sign=check] … .pp-art:last-child rect перекрашивал не тот слой при любой
    // правке Check; плашку держит Check plate="surface" (SignHero, Sprout)
    for (const r of paperRules) for (const x of r.selectors) expect(x, x).not.toMatch(/\.pp-art|\brect\b|\bpath\b/);
  });

  it('итог — без коробки: карточка без заливки, тени и скругления, нет второго листа в полосе, действие на линии', () => {
    const card = decls(paperRules, '.pa-outcome-card');
    expect(card).not.toMatch(/box-shadow|background|border-radius|overflow/);
    expect(paperRules.flatMap((r) => r.selectors).some((x) => x.includes('.pa-outcome-band::before'))).toBe(false);
    const action = decls(paperRules, '.ds-btn.pa-outcome-action');
    expect(action).toMatch(/border-top:\s*1px solid var\(--paper-sunk\)/);
    expect(action).toMatch(/background:\s*transparent/);
  });

  it('слот знака у чипа — только с меткой (pa-chip--mark): у чипа без знака поля ровные', () => {
    expect(decls(paperRules, '.ds-chip.pa-chip--mark')).toContain('padding-left: 8px');
    expect(decls(paperRules, '.ds-chip.pa-chip')).toBe('');
  });

  it('размер листа-героя — по ширине самого листа (container query), разворот — с 1024', () => {
    expect(src).toMatch(/\.pa-sheet\s*\{[^}]*container:\s*pa-sheet \/ inline-size/);
    expect(src).toContain('@container pa-sheet (max-width: 400px)');
    expect(src).toContain('@media (min-width: 1024px) and (min-height: 501px), (min-width: 1024px) and (pointer: fine)');
  });
});

// #1674, К2а: баннеры и служебные плашки — заметка между линиями (.pp-block--note), а не лист цветной бумаги.
describe('заметка между линиями (.pp-block--note)', () => {
  const paper = rules('paper.css');
  const cssAll = [...readdirSync(__dirname).filter((n) => n.endsWith('.css')), '../index.css'].flatMap((n) => rules(n));
  const NOTES = ['sb-today', 'th-card', 'tk-goal', 'tk-meet', 'aa-head-sign'];
  const FILES = [
    'components/therapy/TherapyCardFrame.tsx', 'components/appShell/SidebarFoot.tsx',
    'pages/AccountPage.tsx', 'sections/profile/ShelfTile.tsx',
  ];
  /** Плашка из списка нарисована цветной бумагой: в одном className с её классом стоит pp-paper. */
  const paperPlate = (tsx: string) => NOTES.some((c) => new RegExp(`className="[^"]*\\bpp-paper\\b[^"]*\\b${c}\\b`).test(tsx));

  it('примитив: без линий (разделы разводит отступ), без заливки и скругления', () => {
    expect(decls(paper, '.pp-block')).not.toMatch(/(^|;)\s*(border|background)[-a-z]*:/);
    const note = decls(paper, '.pp-block--note');
    expect(note).toContain('background: none');
    expect(note).toContain('border-radius: 0');
    expect(decls(paper, '.pp-block-title')).toContain('var(--serif)');
  });

  it('сверка ловит лист бумаги и пропускает заметку (образец и контрольный образец)', () => {
    expect(paperPlate('<div className="pp-paper sb-today" />')).toBe(true);
    expect(paperPlate('<div className="pp-block pp-block--note sb-today" />')).toBe(false);
  });

  it.each(FILES)('%s — плашка заметкой, не цветной бумагой', (f) => {
    const tsx = read(`../${f}`);
    expect(paperPlate(tsx)).toBe(false);
    expect(tsx).toMatch(/pp-block(--note|-sign)/);
  });

  it('CSS не красит плашки заливкой и скруглением, старых классов шапки баннера нет', () => {
    for (const r of cssAll) {
      for (const sel of r.selectors) {
        if (!NOTES.some((c) => new RegExp(`\\.${c}(?![-\\w])`).test(sel))) continue;
        if (/:hover|--skel|\.skel/.test(sel)) continue;
        expect(r.body, sel).not.toMatch(/(^|;)\s*background(-color)?:\s*(?!none|transparent)/);
        expect(r.body, sel).not.toMatch(/border-radius:\s*(?!0)/);
      }
    }
    const old = /\.(th-card-(head|sign|title|sub)|cd-explainer-top|sb-today-label)(?![-\w])/;
    for (const r of cssAll) for (const sel of r.selectors) expect(sel).not.toMatch(old);
  });

});
