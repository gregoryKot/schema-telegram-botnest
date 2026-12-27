// @vitest-environment node
// Сверка правил «один стиль», которые держат все экраны, а не один примитив
// (#906, волна 3): разделитель, два кегля засечного, ритм страницы, высота
// навигации. Читает все styles/*.css, index.css и .tsx пакета (без тестов).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const SRC = join(__dirname, '..');
// `@import …;` правил не несёт, но без вырезки прилип бы к первому селектору файла.
const stripC = (s: string) => s.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@import[^;]*;/g, '');
const cssFiles = readdirSync(__dirname).filter((f) => f.endsWith('.css'));
const cssText = (f: string) => stripC(readFileSync(join(__dirname, f), 'utf8'));
const indexCss = stripC(readFileSync(join(SRC, 'index.css'), 'utf8'));

type Rule = { subjects: string[]; body: string };
/** Самые внутренние правила; «субъект» — последний составной селектор. */
function rules(css: string): Rule[] {
  return [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].map((m) => ({
    subjects: m[1].split(',').map((s) => s.trim().split(/[\s>+~]+/).pop() ?? ''),
    body: m[2],
  }));
}
const hasClass = (subject: string, cls: string) => new RegExp(`\\.${cls}(?![\\w-])`).test(subject);
const declares = (body: string, props: string[]) =>
  body.split(';').some((d) => props.includes(d.split(':')[0].trim()));

function walk(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' ? [] : walk(p);
    return /\.tsx$/.test(e.name) && !/\.(test|test-helpers)\.tsx$/.test(e.name) ? [p] : [];
  });
}

/** Литералы выражения; ветки тернарника (`a ? 'x' : 'y'`) — взаимоисключающие, каждая со своим списком. */
const literals = (e: string) => [...e.matchAll(/"([^"]*)"|'([^']*)'|`([^`]*)`/g)]
  .map((l) => (l[1] ?? l[2] ?? l[3]).replace(/\$\{[^}]*\}/g, ' ')).join(' ');

/** Классы каждого className: строка в кавычках или литералы выражения в {}. */
function classLists(src: string): string[][] {
  const out: string[][] = [];
  for (const m of src.matchAll(/className=(?:"([^"]*)"|\{)/g)) {
    let texts = [m[1] ?? ''];
    if (m[1] === undefined) {
      let depth = 1, i = m.index! + m[0].length;
      const start = i;
      for (; i < src.length && depth > 0; i++) depth += src[i] === '{' ? 1 : src[i] === '}' ? -1 : 0;
      const [head, ...alts] = src.slice(start, i - 1).split(/\s\?\s|\s:\s/);
      texts = [literals(head), ...alts.map((a) => `${literals(head)} ${literals(a)}`)];
    }
    for (const t of texts) out.push(t.split(/\s+/).filter((x) => /^[a-zA-Z][\w-]*$/.test(x)));
  }
  return out;
}
const lists = walk(SRC).flatMap((f) => classLists(readFileSync(f, 'utf8')).map((l) => ({ f: f.slice(SRC.length + 1), l })));
const allRules = [...cssFiles.flatMap((f) => rules(cssText(f)).map((r) => ({ ...r, f }))), ...rules(indexCss).map((r) => ({ ...r, f: 'index.css' }))];

/** --line в border-top/bottom — только у контуров: край полосы или рамка самостоятельного блока. */
const LINE_OUTLINES: Record<string, string> = {
  '.ds-sheet-head': 'нижний край шапки листа',
  '.pl2-header': 'нижний край закреплённой шапки лендинга и мини-тестов',
  '.sks-card-top': 'нижний край силуэта шапки карточки клиента — тот же контур, что у .tk-head (ревью r1, L5)',
  '.tq-bar': 'нижний край верхней полосы вопроса',
  '.mm2-bar': 'нижний край полосы выбора карт',
  '.pa-chips-line': 'нижний край полосы чипов на линии: выбранный чип подчёркнут по ней',
};
/** --line-strong — только там, где бледный --paper-sunk не виден: внутри серой плитки или на цветном листе. */
const STRONG_LINES: Record<string, string> = {
  '.cd-entry-more': 'раскрытие записи внутри плитки дневника клиента',
  '.chw-example + .chw-example': 'примеры колеса детства в плитке',
  '.nd-row + .nd-row': 'строки листа потребности в плитке',
  '.nd-bars': 'черта над полосками листа потребности',
  '.ss-mini + .ss-mini': 'мини-строки результата на плитке',
  '.ex2-sense': 'поля чувств письма на цветном листе',
};
const selectorsOf = (css: string, re: RegExp) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
  .filter((m) => re.test(m[2])).map((m) => m[1].trim());
const LINE_BORDER = /border-(?:top|bottom):\s*1px\s+solid\s+var\(--line\)/;

/** Все css сверки разделителя: styles/*.css и index.css (до 2026-11-08 index.css в неё не входил). */
const dividerFiles = [...cssFiles, 'index.css'];
const dividerText = (f: string) => (f === 'index.css' ? indexCss : cssText(f));

describe('один токен разделителя', () => {
  // Разделитель строк, разделов и футеров — --paper-sunk; --line — контуры из списка выше; на песочной панели — --panel-line;
  // на цветном листе группы Справочника — --gr-rule(-head), на листе SignGroup и трекера — --sg-rule, на листе раздела «Настроек» — --st-rule, внутри серой плитки — --line-strong: светлая --paper-sunk на оттенке листа не видна (guideLeafRows.test.ts).
  const badLines = (css: string) => [...css.matchAll(/([^{}]+)\{([^{}]*)\}/g)].flatMap(([, sel, body]) =>
    [...body.matchAll(/border-(?:top|bottom):\s*1px\s+(\w+)\s+(var\([^)]*\)|[^;}\s]+)/g)]
      .filter((m) => m[1] !== 'solid' || !(/^var\(--(line|paper-sunk|panel-line|gr-rule|gr-rule-head|sg-rule|st-rule)\)$/.test(m[2])
        || (m[2] === 'var(--line-strong)' && sel.trim() in STRONG_LINES))).map((m) => `${sel.trim()}: ${m[0]}`));
  it.each(dividerFiles)('%s: линии 1px — solid и токен разделителя/контура', (f) => {
    expect(badLines(dividerText(f))).toEqual([]);
  });
  it('--line-strong — только у мест из списка; записей без такой линии в нём нет', () => {
    expect(badLines('.x-row + .x-row { border-top: 1px solid var(--line-strong); }')).toHaveLength(1);
    const used = new Set(dividerFiles.flatMap((f) => selectorsOf(dividerText(f), /border-(?:top|bottom):\s*1px\s+solid\s+var\(--line-strong\)/)));
    expect([...used].sort()).toEqual(Object.keys(STRONG_LINES).sort());
  });
  it.each(dividerFiles)('%s: --line в border-top/bottom только у контуров из списка', (f) => {
    const bad = selectorsOf(dividerText(f), LINE_BORDER).filter((sel) => !(sel in LINE_OUTLINES));
    expect(bad).toEqual([]);
  });
  // Запись списка живёт, пока у селектора есть такая линия: устаревшая запись — готовое разрешение для чужого правила.
  it('список контуров без устаревших записей: у каждого селектора линия --line есть в css', () => {
    const used = new Set(dividerFiles.flatMap((f) => selectorsOf(dividerText(f), LINE_BORDER)));
    expect(Object.keys(LINE_OUTLINES).filter((sel) => !used.has(sel))).toEqual([]);
  });
  it('гейт ловит разделитель на --line и пропускает контур', () => {
    expect(selectorsOf('.x-row + .x-row { border-top: 1px solid var(--line); }', LINE_BORDER)).toEqual(['.x-row + .x-row']);
    expect(selectorsOf('.ds-sheet-head { border-bottom: 1px solid var(--line); }', LINE_BORDER).every((s) => s in LINE_OUTLINES)).toBe(true);
    expect(selectorsOf('.x-row { border-top: 1px solid var(--paper-sunk); }', LINE_BORDER)).toEqual([]);
  });
});

describe('два кегля засечного', () => {
  it.each(cssFiles.filter((f) => f !== 'cabinet.css'))('%s: у правил ds-h1/h2/h3 нет font-size и font:', (f) => {
    const bad = rules(cssText(f)).filter((r) => r.subjects.some((s) => /\.ds-h[123](?![\w-])/.test(s)) && declares(r.body, ['font-size', 'font']));
    expect(bad.map((r) => r.subjects.join(','))).toEqual([]);
  });
  it('в .tsx у соседа ds-h* по className нет своего кегля в css', () => {
    const bad = new Set<string>();
    for (const { f, l } of lists) {
      if (!l.some((c) => /^ds-h[123]$/.test(c))) continue;
      for (const c of l.filter((x) => !/^ds-h[123]$/.test(x))) {
        if (allRules.some((r) => r.subjects.some((s) => hasClass(s, c)) && declares(r.body, ['font-size', 'font']))) bad.add(`${f}: ${c}`);
      }
    }
    expect([...bad]).toEqual([]);
  });
});

describe('ритм страницы — только от ds-page', () => {
  const pageClasses = new Set(['ds-page']);
  for (const { l } of lists) if (l.includes('ds-page')) l.forEach((c) => pageClasses.add(c));
  it.each(cssFiles.filter((f) => f !== 'cabinet.css'))('%s: у страниц нет gap и вертикальных padding', (f) => {
    const bad = rules(cssText(f)).filter((r) => r.subjects.some((s) => [...pageClasses].some((c) => hasClass(s, c)))
      && declares(r.body, ['gap', 'row-gap', 'padding', 'padding-top', 'padding-bottom', 'padding-block']));
    expect(bad.map((r) => r.subjects.join(','))).toEqual([]);
  });
  // Инлайн-стиль css-сверка не видит: силуэт «Сегодня» (AppShellSkeleton) держал gap: 24 при ds-page.
  const inlineRhythm = (src: string) => [...src.matchAll(/<\w+\s[^<>]*?\bds-page\b[^<>]*>/g)]
    .map((m) => m[0]).filter((tag) => /style=\{\{[^}]*\b(gap|rowGap|padding|paddingTop|paddingBottom|paddingBlock)\s*:/.test(tag));
  it('в .tsx у тега с ds-page нет инлайн gap и вертикальных padding', () => {
    const bad = walk(SRC).flatMap((f) => inlineRhythm(readFileSync(f, 'utf8')).map((t) => `${f.slice(SRC.length + 1)}: ${t}`));
    expect(bad).toEqual([]);
  });
  it('сверка ловит инлайн-ритм у ds-page и пропускает ширину', () => {
    expect(inlineRhythm('<div className="ds-page" style={{ maxWidth: 600, gap: 24 }}>')).toHaveLength(1);
    expect(inlineRhythm('<div className="ds-page" style={{ maxWidth: 600, paddingLeft: 8 }}>')).toEqual([]);
  });
});

describe('высота навигации: документ = код', () => {
  it('REDESIGN: «нижний таб-бар» с h<--mobile-nav-h>, без h76', () => {
    const n = indexCss.match(/--mobile-nav-h:\s*(\d+)px/)?.[1];
    expect(n).toBeTruthy();
    const doc = readFileSync(join(__dirname, '../../../docs/design/REDESIGN_2026-10.md'), 'utf8');
    const line = doc.split('\n').find((s) => s.includes('нижний таб-бар')) ?? '';
    expect(line).toContain(`h${n}`);
    expect(line).not.toContain('h76');
  });
});

// #920 переименовал группу --ink…/--on-ink… в --panel…/--on-panel…. var() без объявления
// не роняет ни сборку, ни консоль: свойство молча теряет значение (тень и затенение под
// «Мне плохо» и текстом согласия пропали при сведении ветки, начатой до #920).
describe('снятые токены --ink/--on-ink нигде не читаются (#920)', () => {
  const OLD = /var\(--(on-)?ink(-[\w-]+)?\)/;
  const files = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = join(dir, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' ? [] : files(p);
    return /\.(css|tsx?)$/.test(e.name) && !/\.test(-helpers)?\.tsx?$/.test(e.name) ? [p] : [];
  });
  it('webapp/src и shared/src: нет var(--ink…) и var(--on-ink…)', () => {
    const bad = [...files(SRC), ...files(join(SRC, '../../shared/src'))]
      .filter((f) => OLD.test(stripC(readFileSync(f, 'utf8'))));
    expect(bad).toEqual([]);
  });
  it('сверка ловит старое имя и пропускает --warn-ink, --ok-ink, --panel', () => {
    for (const bad of ['var(--ink)', 'var(--on-ink-faint)', 'color-mix(in srgb, var(--ink) 25%, transparent)']) expect(OLD.test(bad), bad).toBe(true);
    for (const ok of ['var(--warn-ink)', 'var(--ok-ink)', 'var(--panel)', 'var(--on-panel-faint)']) expect(OLD.test(ok), ok).toBe(false);
  });
});
