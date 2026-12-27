// @vitest-environment node
// Карточка клиента (#906, волна 1; живая бумага — b30): закреплённой панели действий на
// телефоне нет, кавычки-глифа и локальных копий примитивов нет, кегль имени — ds-h2
// без своего размера, аватар — бумага тона клиента. CSS в jsdom не исполняется, поэтому
// сверяем строки therapist-card.css (приём safeTop.test.ts).
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PHONE_MEDIA, DESKTOP_MEDIA } from '../utils/phoneLayout';

const strip = (f: string) => readFileSync(join(__dirname, f), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
const css = strip('therapist-card.css');
const overview = strip('client-overview.css');
const sessions = strip('therapist-sessions-tasks.css');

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

// Локальные копии примитивов и плитки, ушедшие вместе с заменой на ds-*.
const GONE = [
  '.tk-actions-main', '.tk-head--quiet-actions', '.tk-quick', '.tk-badges', '.tk-offline', '.tk-edit', '.tk-name-row',
  '.tk-tile', '.tk-tile-title', '.tk-tile-item', '.tk-tiles', '.tk-quote', '.tk-goal-text', '.tk-mode-col', '.tk-modes',
  '.tk-card-label', '.tk-next-edit', '.tk-next-sub', '.tk-action', '.tk-actions-grid', '.tk-hint', '.tk-block', '.tk-day',
  // b30: цветные квадратики-буллеты, плитки доменов с подложкой и колонки режимов с чертой ушли в SignGroup.
  '.tk-group', '.tk-groups--tiles', '.tk-groups--cols', '.tk-missing', '.tk-missing-text',
  // Режимы на «Обзоре» — строкой SelectedModes, как в «Концептуализации»: групп на бумаге нет.
  '.tk-groups-box', '.tk-groups', '.tk-item',
  // Заголовок секции «Обзора» — eyebrow (.ds-label), ссылки-дубли вкладок ушли.
  '.tk-sec-head',
];

describe('therapist-card.css: тихая карточка клиента (#906)', () => {
  it('закреплённой панели действий нет: ни position: fixed, ни .tk-actions-main', () => {
    expect(css).not.toContain('position: fixed');
    expect(css).not.toContain('.tk-actions-main');
    expect(css).not.toContain('padding-bottom: 96px');
  });

  it.each(GONE)('%s больше не объявлен (заменён примитивом ds-*)', (cls) => {
    expect(css).not.toMatch(new RegExp(`${cls.replace(/[.-]/g, '\\$&')}(?![\\w-])`));
  });

  it('кегль имени задаёт ds-h2/ds-h3: у .tk-name только перенос', () => {
    for (const d of [decls(css, '.tk-name'), decls(phone, '.tk-name'), decls(phone, '.tk-name--long')]) {
      expect(d).not.toContain('font');
    }
  });

  it('аватара и строки «Встреча» (.tc-meeting) в шапке нет: встреча — eyebrow, в therapist-card.css нет .mm2-item и .tk-menu', () => {
    expect(css).not.toMatch(/\.tk-avatar|\.tc-meeting/);
    expect(css).not.toContain('.mm2-item');
    expect(css).not.toContain('.tk-menu');
  });

  it('цвета — только токенами и бумагой; размытия и тёмной акцентной карточки нет', () => {
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
    expect(css).not.toMatch(/blur|backdrop-filter|ds-card--accent/);
  });
});

// QA 2026-11: длинное имя клиента рвалось посреди слова («Константинопо/льская»),
// длинное слово заметки сессии уезжало за правый край карточки на телефоне.
describe('therapist-card.css, client-overview.css: имя и заметка (QA 2026-11)', () => {
  // b30: одной строкой с многоточием длинное имя не было видно целиком нигде — теперь перенос.
  it('имя не рвётся посреди слова и переносится: обычное — две строки, длинное — до трёх', () => {
    for (const d of [decls(css, '.tk-name'), decls(css, '.tk-name--long')]) {
      expect(d).not.toContain('anywhere');
      expect(d).not.toContain('word-break');
    }
    // Слово шире шапки всё же переносится, а не уходит за край экрана.
    expect(decls(css, '.tk-name')).toContain('overflow-wrap: break-word');
    expect(decls(css, '.tk-name')).not.toContain('nowrap');
    expect(decls(css, '.tk-name')).toContain('-webkit-line-clamp: 2');
    expect(decls(css, '.tk-name--long')).toContain('-webkit-line-clamp: 3');
    // Кнопки шапки не наезжают на имя: своя колонка по ширине кнопок, имя берёт остаток.
    expect(decls(css, '.tk-head-row')).toContain('grid-template-columns: 44px minmax(0, 1fr) auto');
  });

  it('заметка сессии: длинное слово переносится, строка ≤65ch; на «Обзоре» фраза из неё обрезается по строкам', () => {
    expect(decls(sessions, '.tsd-text')).toMatch(/overflow-wrap: (anywhere|break-word)/);
    expect(decls(sessions, '.tsd-text')).toContain('max-width: 65ch');
    expect(decls(overview, '.ov-t')).toContain('-webkit-line-clamp');
    expect(decls(overview, '.ov-t')).toMatch(/overflow-wrap: (anywhere|break-word)/);
  });
});

// b30: «Обзор» — живая бумага: «Встречи» — лист неба, трекер — лист соломы; белые листы — тень сплошным слоем.
describe('therapist-card.css: «Обзор» на бумаге (b30)', () => {
  it('лист .tk-leaf задаёт только поля, без тени', () => {
    expect(decls(css, '.tk-leaf')).not.toContain('box-shadow');
  });

  it('незаполненное во «Встречах» — тихо (--text-sub), без красного', () => {
    expect(decls(css, '.tk-meet-none')).toContain('color: var(--text-sub)');
    expect(decls(css, '.tk-meet-none')).not.toMatch(/err|red|accent/);
  });

  it('вкладки — общие LineTabs: своей маски и счётчика у карточки нет; на телефоне число — точкой', () => {
    expect(css).not.toMatch(/\.tk-tabs\.is-fade|\.tk-count/);
    expect(decls(phone, '.tk-tabs .ds-count.lt-count')).toContain('font-size: 0');
    // База числа стоит до блока телефона — иначе при равной специфичности перебивает точку.
    expect(css.indexOf('.tk-tabs .ds-count.lt-count')).toBeLessThan(css.indexOf(`@media ${PHONE_MEDIA}`));
  });
});

// Владелец 2026-11-06: при уходе с «Графических карт» шапка прыгала вбок —
// #962 давал ей там поле 16px вместо колонки кабинета. Шапка одна на все
// вкладки; полоса карт над холстом встаёт в колонку с тем же полем, что у
// шапки. Два места обязаны совпадать — сверка здесь (правило №4).
describe('therapist-card.css: шапка не прыгает между вкладками (2026-11-06)', () => {
  const col = block(css, `@media ${DESKTOP_MEDIA} {\n  .tk-tabs-body`);
  it('модификаторов у шапки нет: одна шапка на все вкладки, «Графические карты» тоже (К25)', () => {
    expect(css).not.toMatch(/\.tk-head--/);
  });

  it('листы карт и строка ошибки создания — поле шапки, только под ≥768', () => {
    const field = decls(css, '.tk-head').match(/padding:\s*20px\s+(calc\(.+?\))\s+0;/)?.[1];
    expect(field).toBe('calc(var(--tk-center) + var(--tk-gutter))');
    for (const sel of ['.tk-tabs-body .mm2-top', '.tk-tabs-body .mm2-create-err']) {
      expect(decls(col, sel)).toBe(`padding-inline: ${field}; padding-right: calc(var(--tk-end) + var(--tk-gutter));`);
      expect(decls(phone, sel)).toBe('');
    }
  });
});
