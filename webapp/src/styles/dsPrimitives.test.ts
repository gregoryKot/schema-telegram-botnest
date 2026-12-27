// @vitest-environment node
// Общие примитивы листов телефона (#906, волна 1, срез Foundation): шапка листа
// и «Назад», полноширинная кнопка, строка-переход с одним шевроном, пустое
// состояние, раскрывашка, тап-цели 44 на телефоне. CSS в jsdom не исполняется,
// поэтому сверяем строки cabinet.css (приём safeTop.test.ts): класс объявлен,
// ключевые объявления на месте, цвета — только токенами.
import { toPx } from '../utils/cssPx.test-helpers';
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { PHONE_MEDIA, DESKTOP_MEDIA } from '../utils/phoneLayout';

const css = toPx(readFileSync(join(__dirname, 'cabinet.css'), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');

/** Тело первого блока, начинающегося с `head` (по балансу скобок). */
function block(src: string, head: string): string {
  const at = src.indexOf(head);
  if (at < 0) return '';
  const open = src.indexOf('{', at);
  let depth = 0;
  for (let i = open; i < src.length; i++) {
    if (src[i] === '{') depth++;
    if (src[i] === '}' && --depth === 0) return src.slice(open + 1, i);
  }
  return '';
}

/** Объявления всех правил, в списке селекторов которых стоит ровно `sel`, через `;`. */
function decls(src: string, sel: string): string {
  return [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) => m[1].split(',').map((s) => s.trim()).includes(sel))
    .map((m) => m[2].trim())
    .join(';');
}

const phone = block(css, `@media ${PHONE_MEDIA}`);
/** Роли текста (кегли примитивов заголовков) — shared/src/theme/type.css. */
const type = toPx(readFileSync(join(__dirname, '../../../shared/src/theme/type.css'), 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '');
/** Тап-цели 44: один блок на телефон и на экран под пальцем (планшет). */
const TAP_MEDIA = '@media (pointer: coarse), (max-width: 767px)';
const tap = block(css, TAP_MEDIA);
/** Всё вне медиа-блоков (десктоп с мышью): там каждый примитив объявлен один раз. */
/** Компьютер (≥768): телефонные примитивы здесь не растягиваются, шапка страницы — не полоса. */
const desk = block(css, `@media ${DESKTOP_MEDIA}`);
const top = css.replace(phone, '').replace(tap, '').replace(desk, '');

/** Файлы, где остался сегмент-капсула (класс ds-seg* или компонент FadeSeg). */
function segLeftovers(files: [string, string][]): string[] {
  return files.filter(([, src]) => /\bds-seg|\bFadeSeg\b/.test(src)).map(([f]) => f);
}

/** Сколько правил вне медиа-блоков объявляют ровно селектор `sel`. */
function declaredTimes(sel: string): number {
  return [...top.matchAll(/([^{}]+)\{([^{}]*)\}/g)]
    .filter((m) => m[1].split(',').map((s) => s.trim()).includes(sel)).length;
}

const NEW_CLASSES = [
  '.ds-sheet-head', '.ds-back', '.ds-btn--lg', '.ds-list-title', '.ds-list-sub', '.ds-chev',
  '.ds-empty', '.ds-fold', '.ds-fold-btn', '.ds-fold-chev', '.ds-fold-body',
];

describe('cabinet.css: примитивы листов (#906)', () => {
  it.each(NEW_CLASSES)('%s объявлен и красится только токенами', (cls) => {
    const d = decls(css, cls);
    expect(d).not.toBe('');
    expect(d).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });

  // Два исполнителя в одном дереве дописали .ds-btn--lg дважды: второе правило
  // молча перекрывало первое. Примитив объявляется один раз вне медиа-блоков.
  it.each(NEW_CLASSES)('%s объявлен ровно один раз вне медиа-блоков', (cls) => {
    expect(declaredTimes(cls)).toBe(1);
  });

  it('cabinet.css подключён в index.css', () => {
    expect(toPx(readFileSync(join(__dirname, '..', 'index.css'), 'utf8'))).toContain("@import './styles/cabinet.css'");
  });

  it('.ds-sheet-head — бар 56 с бордером --line на фоне --bg; заголовок растягивается, правый слот у края', () => {
    const d = decls(css, '.ds-sheet-head');
    expect(d).toContain('display: flex');
    expect(d).toContain('min-height: 56px');
    expect(d).toContain('border-bottom: 1px solid var(--line)');
    expect(d).toContain('background: var(--bg)');
    for (const h of ['.ds-h1', '.ds-h2', '.ds-h3']) {
      expect(decls(css, `.ds-sheet-head > ${h}`), h).toContain('flex: 1');
      expect(decls(css, `.ds-sheet-head > ${h}`), h).toContain('margin: 0'); // .ds-h1 несёт 8px сверху
    }
    expect(decls(css, '.ds-sheet-head > :last-child')).toContain('margin-left: auto');
    expect(decls(phone, '.ds-sheet-head')).toContain('padding: 0 16px');
  });

  it('.ds-back — тихая ссылка --fs-small/500, тап-цель 44, без рамки и фона', () => {
    const d = decls(css, '.ds-back');
    expect(d).toContain('min-height: 44px');
    expect(d).toContain('font: 500 var(--fs-small) var(--sans)');
    expect(d).toContain('color: var(--text-muted)');
    expect(d).toContain('border: none');
    expect(d).toContain('background: none');
    expect(decls(css, '.ds-back:hover')).toContain('color: var(--text)');
  });

  it('.ds-btn--lg — полноширинное главное действие листа: h52, 16px, пилюля от .ds-btn', () => {
    const d = decls(css, '.ds-btn--lg');
    expect(d).toContain('min-height: 52px');
    expect(d).toContain('height: auto'); // базовый .ds-btn задаёт height: 44px
    expect(d).toContain('width: 100%');
    expect(decls(phone, '.ds-btn--lg')).toContain('width: 100%'); // во всю колонку — только на телефоне
    expect(decls(top, '.ds-btn--lg')).not.toContain('width');
    expect(d).not.toContain('border-radius');
    expect(decls(css, '.ds-btn')).toContain('border-radius: var(--r-pill)');
    expect(d).toContain('font-size: 16px');
  });

  it('строка-переход: заголовок 14/600, подпись = ds-sub, знак перехода — «→», не шеврон «›»', () => {
    expect(decls(css, '.ds-list-title')).toContain('font-size: 14px');
    expect(decls(css, '.ds-list-title')).toContain('font-weight: 600');
    expect(decls(css, '.ds-list-sub')).toBe(decls(css, '.ds-sub'));
    const chev = decls(css, '.ds-chev');
    expect(chev).toContain('color: var(--text-sub)');
    expect(chev).toContain('margin-left: auto');
    const mark = decls(css, '.ds-chev:empty::before');
    expect(mark).toContain("content: '→'");
    expect(mark).not.toMatch(/mask/);
    // шеврон остаётся только у раскрывашки
    expect(decls(css, '.ds-fold-chev::before')).toMatch(/mask: var\(--chev-mask\)/);
  });

  it('.ds-empty — Manrope 14 цветом --text-muted, без курсива и отступов', () => {
    const d = decls(css, '.ds-empty');
    expect(d).toContain('14px');
    expect(d).toContain('var(--sans)');
    expect(d).toContain('color: var(--text-muted)');
    expect(d).toContain('font-style: normal');
    expect(d).toContain('margin: 0');
    expect(d).toContain('text-align: left');
  });

  it('.ds-fold — без коробки: линии сверху и снизу, кнопка во всю ширину h48, шеврон переворачивается по aria-expanded', () => {
    const fold = decls(css, '.ds-fold');
    expect(fold).toContain('border-block: 1px solid var(--line)');
    expect(fold).toContain('background: none');
    expect(fold).toContain('border-radius: 0');
    expect(fold).not.toMatch(/border-radius: [1-9]/);
    // Кольцо фокуса кнопки (outline-offset 3px в index.css) рисуется снаружи —
    // overflow: hidden на контейнере прятал бы его от клавиатуры (WCAG 2.4.7).
    expect(fold).not.toContain('overflow: hidden');
    const btn = decls(css, '.ds-fold-btn');
    expect(btn).toContain('width: 100%');
    expect(btn).toContain('min-height: 48px');
    expect(btn).toContain('justify-content: space-between');
    expect(btn).toContain('background: transparent');
    expect(btn).toContain('border: none');
    expect(decls(css, '.ds-fold-chev')).toContain('color: var(--text-faint)');
    expect(decls(css, '.ds-fold-btn[aria-expanded="true"] .ds-fold-chev')).toContain('transform: rotate(180deg)');
    expect(decls(css, '.ds-fold-body')).toContain('border-top: 1px solid var(--paper-sunk)');
  });

  it('.ds-label — подзаголовок заголовочным шрифтом весом 600, без капса', () => {
    const d = decls(css, '.ds-label');
    expect(d).toContain('font: var(--type-section)');
    expect(d).not.toContain('text-transform');
    expect(decls(type, ':root')).toMatch(/--type-section: 600 [^;]+ var\(--font-serif\)/);
  });

  it('на телефоне и под пальцем: иконочная кнопка 44×44, малая кнопка 44 (вне блока 40); ds-h1 32 — только телефон', () => {
    expect(phone).not.toBe('');
    expect(tap).not.toBe('');
    expect(decls(tap, '.ds-btn--icon')).toContain('width: 44px');
    expect(decls(tap, '.ds-btn--icon')).toContain('height: 44px');
    expect(decls(css, '.ds-h1')).toContain('font: var(--type-page)');
    expect(decls(phone, '.ds-h1')).toBe(''); // телефонный кегль — у роли
    expect(decls(block(type, `@media ${PHONE_MEDIA}`), ':root')).toMatch(/--type-page: 700 32px/);
    expect(decls(type, ':root')).toMatch(/--type-page: 700 40px/);
    expect(decls(tap, '.ds-btn--sm')).toContain('height: 44px');
    expect(decls(top, '.ds-btn--sm')).toContain('height: 40px');
  });

  // QA 2026-11: вкладки карточки клиента были ~35px (padding 0 0 14px без
  // min-height) на любом экране, ссылки/сегменты/малые кнопки на планшете —
  // 20/30/40: блок телефона по ширине пальца на планшете не видел.
  it('.ds-tab — 44 на телефоне и под пальцем (pointer: coarse); десктоп с мышью не меняется', () => {
    expect(decls(tap, '.ds-tab')).toContain('min-height: 44px');
    expect(decls(tap, '.ds-tab')).toContain('min-width: 44px'); // короткая вкладка «Обзор» была 42 в ширину
    expect(decls(tap, '.ds-tab')).toContain('flex-shrink: 0'); // иначе min-width снимает min-width: auto и лента сжимает вкладки
    expect(decls(top, '.ds-tab')).not.toContain('min-height');
    for (const sel of ['.ds-tab', '.ds-link', '.ds-btn--sm']) {
      expect(decls(tap, sel), sel).toMatch(/(min-)?height: 44px/);
    }
  });

  // QA 2026-11 (T-16): поле имени «Новый клиент» — 37, сайдбар на планшете
  // под пальцем — 34–38 (режим, поиск, строки клиентов).
  it('поле имени нового клиента и сайдбар кабинета — 44 в блоке тап-целей', () => {
    for (const sel of ['.tc-add-name', '.sb-mode-btn', '.sb-search', '.sb-client-item']) {
      expect(decls(tap, sel), sel).toContain('min-height: 44px');
    }
  });

  it('тап-цели живут в одном блоке: в блоке раскладки телефона их нет, второго блока pointer: coarse нет', () => {
    expect(css.split(TAP_MEDIA)).toHaveLength(2);
    expect(css.match(/@media \(pointer: coarse\)/g)).toHaveLength(1);
    for (const sel of ['.ds-tab', '.ds-btn--icon', '.ds-btn--sm', '.ds-input--search', '.ds-input--sm', '.ds-chip--toggle', '.ds-link', '.ds-menu-item']) {
      expect(decls(phone, sel), sel).toBe('');
    }
  });
});

describe('cabinet.css: поправки координатора волны 1 (#906)', () => {
  it('одинокий «← Назад» в .ds-sheet-head остаётся слева: правило :first-child сильнее «последний ребёнок — вправо»', () => {
    expect(decls(top, '.ds-sheet-head > .ds-back:first-child')).toContain('margin-left: 0');
    expect(decls(top, '.ds-sheet-head > :last-child')).toContain('margin-left: auto');
  });
  it('.ds-avatar — буква в тонком кольце --line-strong на тихой заливке', () => {
    const av = decls(top, '.ds-avatar');
    expect(av).toContain('background: var(--surface-3)');
    expect(av).toContain('box-shadow: inset 0 0 0 1px var(--line-strong)');
    expect(av).toContain('font-family: var(--sans)');
    expect(av).not.toMatch(/oklch|--h\b|#fff/i);
    // Модификаторы заливки и тона ушли: один вид у всех аватаров.
    expect(css).not.toMatch(/\.ds-avatar(--|\.tone-)/);
  });
  it('на акцентной карточке подпись, подпись-строка и ссылка — светлые токеном --on-accent', () => {
    for (const sel of ['.ds-card--accent .ds-label', '.ds-card--accent .ds-sub', '.ds-card--accent .ds-link']) {
      expect(decls(top, sel), sel).toContain('color: var(--on-accent)');
    }
  });
});

describe('cabinet.css: примитивы волны 2 (#906)', () => {
  const WAVE2 = [
    '.ds-input--search', '.ds-input--sm', '.ds-chip--toggle', '.ds-list-body',
    '.ds-list-row--nav', '.ds-list-row--inset', '.ds-card--nav',
  ];
  it.each(WAVE2)('%s объявлен один раз вне медиа и красится токенами', (cls) => {
    expect(declaredTimes(cls)).toBe(1);
    expect(decls(css, cls)).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });
  // Серая капсула-сегмент (iOS) ушла из сайта (#1619): разделы — вкладки на линии (LineTabs), выбор значения — чипы.
  it('сегмента ds-seg и FadeSeg в исходниках сайта и shared нет', () => {
    const roots = [join(__dirname, '..'), join(__dirname, '..', '..', '..', 'shared', 'src')];
    const files = roots.flatMap((root) => (readdirSync(root, { recursive: true }) as string[])
      .filter((f) => /\.(tsx?|css)$/.test(f) && !f.includes('.test.'))
      .map((f): [string, string] => [f, toPx(readFileSync(join(root, f), 'utf8'))]));
    expect(files.length).toBeGreaterThan(100);
    expect(segLeftovers(files)).toEqual([]);
  });
  it('запрет сегмента ловит класс и компонент, соседние имена не задевает', () => {
    expect(segLeftovers([['a.tsx', '<div className="ds-seg ds-seg--full">'], ['b.css', '.x .ds-seg-btn {}'], ['c.tsx', '<FadeSeg />']]))
      .toEqual(['a.tsx', 'b.css', 'c.tsx']);
    expect(segLeftovers([['d.tsx', '<div className="lt-strip mm2-seg kids-seg">'], ['e.tsx', 'FadeSegment']])).toEqual([]);
  });
  it('поля: поиск и компактное, 16px под пальцем (и на iPad), resize: none остаётся', () => {
    expect(decls(top, '.ds-input--search')).toContain('height: 40px');
    expect(decls(tap, '.ds-input--search')).toContain('height: 44px');
    expect(decls(top, '.ds-input--sm')).toContain('width: auto');
    expect(decls(top, '.ds-input--sm')).toContain('height: 40px');
    expect(decls(tap, '.ds-input--sm')).toContain('height: 44px');
    expect(decls(tap, '.ds-input')).toContain('font-size: 16px');
    expect(decls(tap, '.ds-textarea')).toContain('font-size: 16px');
    expect(decls(top, '.ds-textarea')).toContain('resize: none');
  });
  it('чип-переключатель: 36 → 44, выбранный — лаванда без tone-fill', () => {
    expect(decls(top, '.ds-chip--toggle')).toContain('min-height: 36px');
    expect(decls(tap, '.ds-chip--toggle')).toContain('min-height: 44px');
    const on = decls(top, '.ds-chip--toggle.is-on');
    expect(on).toContain('background: var(--accent-soft)');
    expect(on).not.toContain('tone-fill');
  });
  it('строка-переход и шеврон', () => {
    expect(decls(top, '.ds-list-row--nav')).toContain('grid-template-columns: minmax(0, 1fr) auto');
    expect(decls(top, '.ds-chev')).toContain('transition');
  });
  it('раскрывашка без коробки, строка-переход без «›» (образец и контрольный)', () => {
    const boxed = (d: string) => /border: 1px|border-radius: [1-9]|background: var\(--surface\)/.test(d);
    expect(boxed('background: var(--surface); border: 1px solid var(--line); border-radius: 16px')).toBe(true);
    expect(boxed(decls(css, '.ds-fold'))).toBe(false);
    const chevRule = decls(css, '.ds-chev:empty::before');
    expect(/mask/.test('-webkit-mask: var(--chev-mask)')).toBe(true);
    expect(/mask/.test(chevRule)).toBe(false);
    expect(chevRule).toContain('→');
  });
  it('карточки: --nav раньше цветных модификаторов', () => {
    const nav = top.indexOf('.ds-card--nav {');
    expect(nav).toBeGreaterThan(-1);
    expect(nav).toBeLessThan(top.indexOf('.ds-card--panel'));
    expect(nav).toBeLessThan(top.indexOf('.ds-card--accent'));
  });
  it('.ds-link: тап 44 на телефоне и под пальцем, не у мыши; один телефонный блок', () => {
    expect(decls(tap, '.ds-link')).toContain('min-height: 44px');
    expect(decls(top, '.ds-link')).not.toContain('min-height');
    expect(css.match(/@media \(max-width: 767px\), \(pointer: coarse\) and \(max-height: 500px\)/g)).toHaveLength(1);
  });
  it('.ds-link--inline: объявлен один раз вне медиа, под пальцем остаётся в строке текста', () => {
    expect(declaredTimes('.ds-link--inline')).toBe(1);
    expect(decls(top, '.ds-link--inline')).toContain('display: inline');
    expect(decls(tap, '.ds-link--inline')).toContain('display: inline');
    expect(decls(tap, '.ds-link--inline')).toContain('min-height: 0');
  });
});

describe('cabinet.css: примитивы волны 3 (#906)', () => {
  const WAVE3 = ['.ds-link--danger', '.ds-input--on-panel', '.ds-menu', '.ds-menu-item', '.ds-backdrop'];
  it.each(WAVE3)('%s объявлен один раз вне медиа и красится токенами', (cls) => {
    expect(declaredTimes(cls)).toBe(1);
    expect(decls(css, cls)).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });
  it('разделитель строк списка — --paper-sunk (заливка-линия), --line только контуры; пунктира нет', () => {
    expect(decls(top, '.ds-list-row')).toContain('border-bottom: 1px solid var(--paper-sunk)');
    expect(decls(top, 'button.ds-list-row')).toContain('border-bottom: 1px solid var(--paper-sunk)');
    expect(css).not.toMatch(/border[a-z-]*:[^;}]*dashed/);
  });
  it('меню «⋯»: fixed с тенью --shadow-2, пункт 44 только под пальцем, опасный — --err', () => {
    expect(decls(top, '.ds-menu')).toContain('position: fixed');
    expect(decls(top, '.ds-menu')).toContain('box-shadow: var(--shadow-2)');
    expect(decls(tap, '.ds-menu-item')).toContain('min-height: 44px');
    expect(decls(phone, '.ds-menu-item')).toBe('');
    expect(decls(top, '.ds-menu-item.is-danger')).toContain('color: var(--accent-red)');
    expect(decls(top, '.ds-backdrop')).toContain('position: fixed');
  });
  it('опасное действие: ссылка и заголовок строки красятся --accent-red', () => {
    expect(decls(top, '.ds-link--danger')).toContain('color: var(--accent-red)');
    expect(decls(top, '.ds-link--danger:hover')).toContain('color: var(--accent-red)');
    expect(decls(top, '.ds-list-row--danger .ds-list-title')).toContain('color: var(--accent-red)');
  });
  it('поле на песочной панели: линия --panel-line, объявлено после .ds-input:focus', () => {
    const f = decls(top, '.ds-input--on-panel');
    expect(f).not.toMatch(/background/);
    expect(f).toContain('border-color: var(--panel-line)');
    expect(f).toContain('color: var(--text)');
    expect(top.indexOf('.ds-input--on-panel {')).toBeGreaterThan(top.indexOf('.ds-input:focus'));
  });
});

describe('cabinet.css: компьютер ≥768 (регрессия 2026-11-04 «кабинет стал как телефон»)', () => {
  it('шапка страницы на компьютере — без полосы: без линии и фона, min-height 0, колонка из --sheet-col', () => {
    const d = decls(desk, '.ds-sheet-head--page');
    expect(d).toContain('border-bottom: none');
    expect(d).toContain('background: none');
    expect(d).toContain('min-height: 0');
    expect(d).toContain('max-width: var(--sheet-col)');
    expect(d).not.toMatch(/var\([^)]*,/); // фолбэков в var() нет
    expect(decls(css, ':root')).toContain('--sheet-col');
  });
  it('на телефоне модификатор --page ничего не меняет: правила для него нет вне ≥768', () => {
    expect(top + phone).not.toContain('.ds-sheet-head--page');
  });

  it('шеврон — не шрифтовой глиф: «›» и «‹» в content запрещены во всех .css', () => {
    expect(glyphContentIn(css)).toEqual([]); // исход «чисто»
    expect(glyphContentIn(".a::after { content: '›'; }")).toHaveLength(1); // исход «поймали»
    expect(glyphContentIn('.a::after { content: "‹"; }')).toHaveLength(1);
    const root = join(__dirname, '../../..');
    const bad = [...cssFiles(join(root, 'shared/src')), ...cssFiles(join(root, 'webapp/src'))]
      .filter((f) => glyphContentIn(toPx(readFileSync(f, 'utf8'))).length > 0);
    expect(bad).toEqual([]);
  });

  it('храповик: файлов с белой коробкой ds-card--flush только убывает (строки на бумаге — ds-rows)', () => {
    const MAX_FLUSH_FILES = 4; // YsqTestRow, CommandPalette, ArticleCard, ArticleSkeletons; снизил — опусти число
    const using = walkFiles(join(__dirname, '..'), /\.tsx$/)
      .filter((f) => !/\.test\./.test(f) && hasFlush(toPx(readFileSync(f, 'utf8'))));
    expect(using.length).toBeLessThanOrEqual(MAX_FLUSH_FILES);
    expect(hasFlush('<div className="ds-card ds-card--flush">')).toBe(true);
    expect(hasFlush('<div className="ds-rows">')).toBe(false);
  });

  it('храповик: файлов с белым листом pp-leaf только убывает (на бумаге — строки .ds-rows и блоки .pp-block)', () => {
    const MAX_LEAF_FILES = 0; // класс удалён: белый лист на бумаге не возвращается
    const using = walkFiles(join(__dirname, '..'), /\.tsx$/)
      .filter((f) => !/\.test\./.test(f) && hasLeaf(toPx(readFileSync(f, 'utf8'))));
    expect(using.length).toBeLessThanOrEqual(MAX_LEAF_FILES);
    expect(hasLeaf('<section className="pp-leaf tk-leaf">')).toBe(true);
    expect(hasLeaf('<section className="pp-block tk-leaf">')).toBe(false);
  });
});

function walkFiles(dir: string, ext: RegExp): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? (e.name === 'node_modules' ? [] : walkFiles(join(dir, e.name), ext)) : ext.test(e.name) ? [join(dir, e.name)] : []);
}
const cssFiles = (dir: string) => walkFiles(dir, /\.css$/);
const glyphContentIn = (src: string) => [...src.replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/content:\s*(['"])[‹›]\1/g)];
const hasFlush = (src: string) => src.includes('ds-card--flush');
const hasLeaf = (src: string) => /\bpp-leaf\b/.test(src);

// Поле ввода — тихая плитка без линии.
describe('поля ввода: тихая плитка', () => {
  const dir = __dirname;
  const fieldRules = [join(dir, '..', 'index.css'), ...readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => join(dir, f))]
    .flatMap((p) => [...toPx(readFileSync(p, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, '').matchAll(/([^{}]+)\{([^{}]*)\}/g)])
    .map((m) => ({ sel: m[1].trim(), body: m[2] }))
    .filter((r) => /\.ds-(input|textarea)\b/.test(r.sel));
  /** Поле на подложке того же --field-bg: своя заливка, иначе плитки не видно. */
  const OWN_FILL: Record<string, string> = {
    '.sw-item .ds-input, .sw-item .ds-textarea': 'var(--surface)', // белые поля в мягкой карточке «Что делали»
    '.st-form--become :is(.ds-input, .ds-textarea)': 'oklch(0.965 0.012 var(--h))', // светлая на цветном листе настроек
  };
  const values = (body: string, prop: RegExp) => [...body.matchAll(new RegExp(`(?:^|;)\\s*(?:${prop.source})\\s*:\\s*([^;]+)`, 'g'))].map((m) => m[1].trim());
  const ownField = (rules: { sel: string; body: string }[]) => rules.filter(({ sel, body }) =>
    values(body, /background(?:-color)?/).some((v) => !['var(--field-bg)', 'none', 'transparent', OWN_FILL[sel]].includes(v))
    || values(body, /border-radius/).some((v) => !/^(0|var\(--r-[a-z0-9-]+\))$/.test(v))).map((r) => r.sel);

  it('чужой css не заводит своё поле: заливка — --field-bg, скругление — токен', () => {
    expect(fieldRules.length).toBeGreaterThan(10);
    expect(ownField(fieldRules)).toEqual([]);
  });
  it('сверка ловит белую заливку и своё скругление; список исключений без устаревших записей', () => {
    expect(ownField([{ sel: '.x .ds-input', body: 'background: var(--surface)' }])).toEqual(['.x .ds-input']);
    expect(ownField([{ sel: '.x .ds-textarea', body: 'border-radius: 12px' }])).toEqual(['.x .ds-textarea']);
    expect(ownField([{ sel: '.ds-input', body: 'background: var(--field-bg); border-radius: var(--r-20)' }])).toEqual([]);
    const live = fieldRules.filter((r) => values(r.body, /background(?:-color)?/).includes(OWN_FILL[r.sel])).map((r) => r.sel);
    expect(live.sort()).toEqual(Object.keys(OWN_FILL).sort());
  });
  it('база: плитка --field-bg со скруглением 20 без линии, фокус — акцент, с клавиатуры видна', () => {
    const base = decls(top, '.ds-input');
    expect(base).toContain('background: var(--field-bg)');
    expect(base).toContain('border-radius: var(--r-20)');
    expect(base).not.toContain('border-bottom');
    expect(decls(top, '.ds-input:focus')).toContain('border-color: var(--accent)');
    expect(decls(top, '.ds-input:focus-visible')).toContain('var(--accent)');
    expect(decls(top, '.ds-textarea')).toMatch(/min-height/);
  });
});

// Кнопки без рамки: вторая — лавандовая пилюля, иконочная — знак на тихой заливке.
describe('кнопки --secondary и --icon: без рамки и коробки', () => {
  const dir = __dirname;
  const sheets = [join(dir, '..', 'index.css'), ...readdirSync(dir).filter((f) => f.endsWith('.css')).map((f) => join(dir, f))]
    .map((p) => toPx(readFileSync(p, 'utf8')).replace(/\/\*[\s\S]*?\*\//g, ''));
  /** Коробка: рамка с толщиной, круг, белая или залитая подложка. */
  const boxy = (body: string) =>
    /(^|;)\s*border(-(top|right|bottom|left))?:\s*(?!none|0\b)[^;]*\d+px\s+(solid|dashed)/.test(body) ||
    /border-radius:\s*50%/.test(body) ||
    /(^|;)\s*background(-color)?:\s*(var\(--(surface|paper-sunk)\)|#fff|white)/i.test(body);
  const rules = sheets.flatMap((src) => [...src.matchAll(/([^{}]+)\{([^{}]*)\}/g)])
    // наведение — тихий квадрат бумаги под знаком (замысел К3), не коробка в покое
    .filter((m) => /\.ds-btn--(secondary|icon)\b/.test(m[1]) && !/:hover/.test(m[1]));

  it('признак коробки ловит рамку, круг и белую подложку, а линию текста и прозрачный фон — нет', () => {
    expect(boxy('border: 1px solid var(--line-strong)')).toBe(true);
    expect(boxy('border-bottom: 1px solid var(--line)')).toBe(true);
    expect(boxy('border-radius: 50%')).toBe(true);
    expect(boxy('background: var(--surface)')).toBe(true);
    expect(boxy('background: transparent; text-decoration: underline 1px var(--line-strong)')).toBe(false);
    expect(boxy('border: none; border-radius: var(--r-8)')).toBe(false);
  });
  it('база: своей рамки нет; текстовая — лавандовая пилюля без подчёркивания, иконочная — на тихой заливке', () => {
    for (const sel of ['.ds-btn--secondary', '.ds-btn--icon']) {
      expect(decls(top, sel), sel).not.toMatch(/(^|;)\s*border(-(top|right|bottom|left|width|style))?:/);
    }
    expect(decls(top, '.ds-btn--secondary')).toContain('background: var(--accent-soft)');
    expect(decls(top, '.ds-btn--icon')).toContain('background: var(--surface-3)');
    expect(decls(top, '.ds-btn--secondary')).not.toContain('underline');
  });
  it('ни одно правило сайта не возвращает им коробку', () => {
    expect(rules.length).toBeGreaterThan(5);
    expect(rules.filter((m) => boxy(m[2])).map((m) => m[1].trim())).toEqual([]);
  });
});
