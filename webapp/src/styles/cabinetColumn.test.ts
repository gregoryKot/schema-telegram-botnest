// @vitest-environment node
// «Почему во всех вкладках разная ширина?» — ширина карточки клиента задана один раз (cabinet-column.css, .tk-col):
// класс стоит на шапке, корне каждой вкладки, пустых разделов и силуэтов, а своей ширины у них нигде нет.
import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { isPhone, parseRules, readCss, type Rule } from './cssRules.test-helpers';

const SRC = join(__dirname, '..');
const read = (f: string) => readFileSync(join(SRC, f), 'utf8');
const COLUMN = 'cabinet-column.css';

/** Корни колонки: сами вкладки и то, что занимает их целиком. */
const ROOTS = ['tk-col', 'tk-head', 'tk-ov', 'tk-tab', 'tk-tab--tasks', 'tcp-page', 'sks-ov', 'sks-ov--tab', 'sks-ov--brief', 'sks-card-top', 'mm2-top', 'mm2-create-err', 'mm2-center--kinds'];
const FILLS = ['tcp-col', 'tcp-extra', 'tcp-blank', 'tcp-blank--one', 'tcp-blank--lead', 'tsd-split', 'tk-empty', 'pl-stack', 'mm2-kinds-tile'];
/** Селектор целит в сам элемент: класс — в последней части; `.tk-tabs-body > .ds-page` — тоже корень вкладки. */
const last = (sel: string) => sel.replace(/:(has|not|is|where)\([^]*?\)(?=$|[\s.:>+~])/g, '').trim().split(/[\s>+~]+/).pop() ?? '';
const hits = (sel: string, names: string[]) => (last(sel).match(/\.[\w-]+/g) ?? []).some((c) => names.includes(c.slice(1)));
const isRoot = (sel: string) => hits(sel, ROOTS) || (/\.tk-tabs-body\b/.test(sel) && hits(sel, ['ds-page', 'page-inner-wide']));

/** Боковые значения шорткатов margin/padding и своя width: `margin: 0 auto` сдвигает колонку так же, как margin-left. */
function sideways(body: string): string | undefined {
  for (const [decl, prop, value] of body.matchAll(/(?:^|[;\s])(margin|padding|width):\s*([^;]+)/g)) {
    if (prop === 'width') { if (!/^(auto|100%)$/.test(value.trim())) return decl; continue; }
    const v = value.trim().split(/\s+(?![^(]*\))/);
    if ([v[1] ?? v[0], v[3] ?? v[1] ?? v[0]].some((x) => !/^0(px)?$/.test(x))) return decl;
  }
  return undefined;
}

/** Ширина, заданная мимо колонки: потолок не none/100%, свой отступ слева, у корней — ещё и боковые поля. */
function ownWidth(rules: Rule[]): string[] {
  const out: string[] = [];
  for (const r of rules.filter((x) => !isPhone(x.media))) {
    for (const sel of r.selectors) {
      const root = isRoot(sel);
      if (!root && !hits(sel, FILLS)) continue;
      const cap = /(?:^|[;\s])max-width:(?!\s*(?:none|100%))[^;]+/.exec(r.body)?.[0];
      const side = root ? /(?:^|[;\s])(?:margin-left|margin-inline|padding-inline|padding-left|padding-right):\s*[^;]+/.exec(r.body)?.[0] : undefined;
      for (const bad of [cap, side, root ? sideways(r.body) : undefined]) if (bad) out.push(`${sel} { ${bad.replace(/^[;\s]+/, '')} }`);
    }
  }
  return out;
}

const tsx = (dir: string): string[] => readdirSync(join(SRC, dir), { withFileTypes: true }).flatMap((e) =>
  e.isDirectory() ? tsx(`${dir}/${e.name}`) : e.name.endsWith('.tsx') && !e.name.includes('.test.') ? [`${dir}/${e.name}`] : []);
/** Страницы кабинета не из карточки клиента: список, бывшие клиенты. */
const NOT_CARD = /\b(tc-page|gr-page|tt-page)\b/;
/** Корни страниц и силуэтов без tk-col. */
const bare = (code: string) => [...code.matchAll(/className=(?:"([^"]*)"|\{`([^`]*)`)/g)].map((m) => m[1] ?? m[2])
  .filter((c) => /(^|\s)(ds-page|page-inner-wide|sks-ov|sks-card-top|tk-head|mm2-top|mm2-create-err|mm2-center--kinds)(\s|$)/.test(c) && !NOT_CARD.test(c) && !/(^|\s)tk-col(\s|$)/.test(c));

describe('карточка клиента: одна колонка на все вкладки', () => {
  it('ширина задана один раз и из переменных кабинета', () => {
    const files = readdirSync(__dirname).filter((f) => f.endsWith('.css'));
    const defs = files.flatMap((f) => readCss(f).filter((r) => r.selectors.some((s) => hits(s, ['tk-col']))).map(() => f));
    expect(defs).toEqual([COLUMN]);
    const body = readCss(COLUMN).find((r) => r.selectors.includes('.main--cabinet .tk-col'))!.body;
    expect(body).toContain('max-width: var(--tk-max)');
    expect(body).toContain('margin: 0 0 0 var(--tk-center)');
    expect(body).toContain('padding-inline: var(--tk-gutter)');
  });

  it('ни один другой файл стилей не меняет ширину вкладок', () => {
    const found = readdirSync(__dirname).filter((f) => f.endsWith('.css') && f !== COLUMN)
      .flatMap((f) => ownWidth(readCss(f)).map((x) => `${f}: ${x}`));
    expect(found).toEqual([]);
  });

  it('класс колонки стоит на корне каждой вкладки, пустого раздела и силуэта', () => {
    const files = [...tsx('components/therapist'), 'components/ModeMapSelector.tsx'];
    expect(files.flatMap((f) => bare(read(f)).map((c) => `${f}: ${c}`))).toEqual([]);
  });

  it('вкладка и шапка держат место под полосу прокрутки одинаково', () => {
    const rule = readCss(COLUMN).find((r) => r.selectors.includes('.tk-head-bar') && /scrollbar-gutter/.test(r.body))!;
    expect(rule.selectors).toContain('.main--cabinet .therapist-scroll--tabs');
  });

  it('образцы: прежние расхождения ловятся, чужое — нет', () => {
    const bad = '.tk-tabs-body > .tk-tab--tasks { max-width: 1000px; } .tk-tabs-body > .ds-page:has(> .tk-empty) { max-width: 69rem; } .tcp-blank--one { max-width: 900px; } .sks-ov--tab { max-width: 900px; } .tk-tab { padding-inline: 8px; } .tk-tab { margin: 0 auto; } .tcp-page { padding: 0 16px; } .tk-tab { width: 900px; }';
    expect(ownWidth(parseRules(bad))).toHaveLength(8);
    const good = '.tk-tab .tn-text { max-width: 65ch; } .tcp-col { max-width: 100%; } .ds-page { max-width: 1200px; } .tk-empty p { max-width: 44ch; } .tcp-blank--one { grid-template-columns: 1fr; } .tk-tab { padding: 24px 0 8px; margin: 0; width: 100%; } .tcp-col { padding: 0 8px; }';
    expect(ownWidth(parseRules(good))).toEqual([]);
    expect(bare('<div className="ds-page tk-tab">')).toEqual(['ds-page tk-tab']);
    expect(bare('<div className={`ds-page tk-tab${x}`}>')).toHaveLength(1);
    expect(bare('<div className="ds-page tk-tab tk-col"><div className="ds-page tc-page"><div className="tk-head-row">')).toEqual([]);
  });
});
