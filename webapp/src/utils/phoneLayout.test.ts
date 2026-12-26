// @vitest-environment node
// Условие «телефон» живёт в utils/phoneLayout.ts; CSS повторяет его буквально.
// Тест не даёт CSS и JS разойтись: любой @media про 767/768 обязан быть
// ровно PHONE_MEDIA или DESKTOP_MEDIA.
import { toPx } from './cssPx.test-helpers';
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { PHONE_MEDIA, DESKTOP_MEDIA } from './phoneLayout';
import { SPREAD_MEDIA, SPREAD_COLUMN_MEDIA, parseRules, isPhone, type Rule } from '../styles/cssRules.test-helpers';

const SRC = path.resolve(__dirname, '..');
/** Общие стили shared/ сайт подключает так же, как свои: условие то же. */
const SHARED = path.resolve(__dirname, '../../../shared/src');
/** Осознанные исключения: касание любой ширины (кабинет, тап-цели). */
const ALLOWED_OTHER = ['@media (pointer: coarse), (max-width: 767px)'];

function cssFiles(dir: string): string[] {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(dir, e.name);
    if (e.isDirectory()) return cssFiles(p);
    return p.endsWith('.css') ? [p] : [];
  });
}

type Device = { w: number; h: number; pointer: 'fine' | 'coarse' };
/** Медиа-запрос вида «(a) and (b), (c)» на устройстве — только признаки PHONE_MEDIA/DESKTOP_MEDIA. */
function matches(query: string, d: Device): boolean {
  return query.split(',').some((alt) => [...alt.matchAll(/\(([\w-]+):\s*([^)]+)\)/g)].every(([, f, v]) => {
    const n = Number.parseFloat(v);
    if (f === 'max-width') return d.w <= n;
    if (f === 'min-width') return d.w >= n;
    if (f === 'max-height') return d.h <= n;
    if (f === 'min-height') return d.h >= n;
    if (f === 'pointer') return d.pointer === v.trim();
    throw new Error(`неизвестный признак ${f}`);
  }));
}
const DEVICES: [string, 'телефон' | 'компьютер', Device][] = [
  ['компьютер 1280×800, мышь', 'компьютер', { w: 1280, h: 800, pointer: 'fine' }],
  ['низкое окно компьютера 1440×480, мышь', 'компьютер', { w: 1440, h: 480, pointer: 'fine' }],
  ['узкий ноутбук 768×600, мышь', 'компьютер', { w: 768, h: 600, pointer: 'fine' }],
  ['окно уже 768 (700×900), мышь', 'телефон', { w: 700, h: 900, pointer: 'fine' }],
  ['планшет 768×1024, палец', 'компьютер', { w: 768, h: 1024, pointer: 'coarse' }],
  ['планшет 1024×768, палец', 'компьютер', { w: 1024, h: 768, pointer: 'coarse' }],
  ['телефон 393×852, палец', 'телефон', { w: 393, h: 852, pointer: 'coarse' }],
  ['телефон в альбомной 844×390, палец', 'телефон', { w: 844, h: 390, pointer: 'coarse' }],
  ['телефон в альбомной 932×430, палец', 'телефон', { w: 932, h: 430, pointer: 'coarse' }],
];

describe('phoneLayout: CSS и JS говорят одно и то же', () => {
  const mediaLines = [...cssFiles(SRC), ...cssFiles(SHARED)].flatMap((f) =>
    toPx(fs.readFileSync(f, 'utf8')).split('\n')
      .filter((l) => /^\s*@media/.test(l) && /76[78]px/.test(l))
      .map((l) => ({ f: path.relative(SRC, f), q: l.trim().replace(/\s*\{.*$/, '') })));

  it('нашёл запросы телефона', () => {
    expect(mediaLines.length).toBeGreaterThan(30);
  });

  it('каждый @media про 767/768 — каноническая строка', () => {
    const bad = mediaLines.filter(({ q }) =>
      q !== `@media ${PHONE_MEDIA}` && q !== `@media ${DESKTOP_MEDIA}` && !ALLOWED_OTHER.includes(q));
    expect(bad).toEqual([]);
  });

  // Инцидент 2026-11-04 (#924): компьютер с мышью при ширине ≥768 — всегда компьютерная раскладка,
  // в том числе в низком окне; телефон в альбомной — телефонная. Каждое устройство — ровно в одном условии.
  it.each(DEVICES)('%s → %s', (_name, expected, d) => {
    const got = [matches(PHONE_MEDIA, d) && 'телефон', matches(DESKTOP_MEDIA, d) && 'компьютер'].filter(Boolean);
    expect(got).toEqual([expected]);
  });

  it('вычислитель запроса ловит промах: голый (min-width: 768px) отдаёт компьютеру и телефон в альбомной', () => {
    expect(matches('(min-width: 768px)', { w: 844, h: 390, pointer: 'coarse' })).toBe(true);
    expect(matches(DESKTOP_MEDIA, { w: 844, h: 390, pointer: 'coarse' })).toBe(false);
  });

  it('телефон под пальцем с низкой высотой входит в PHONE_MEDIA, планшет и мышь — нет', () => {
    expect(PHONE_MEDIA).toContain('(pointer: coarse) and (max-height: 500px)');
    expect(DESKTOP_MEDIA).toContain('(min-height: 501px)');
    expect(DESKTOP_MEDIA).toContain('(pointer: fine)');
  });

  // Разворот (paper-app.css) и его колонка (sheet-exercises.css: aside ExScreen после формы) — дополнения, иначе на
  // каком-то устройстве подсказка встала бы между листом и полем; 1100×480 под пальцем — колонкой (низкий экран).
  it('разворот SpreadLayout и колонка разворота — дополнения, строки в CSS канонические', () => {
    const css = (f: string) => toPx(fs.readFileSync(path.join(SRC, 'styles', f), 'utf8'));
    expect(css('paper-app.css')).toContain(`@media ${SPREAD_MEDIA} {\n  .pa-spread {`);
    expect(css('sheet-exercises.css')).toContain(`@media ${SPREAD_COLUMN_MEDIA} {\n  .ex2-body--spread .pa-spread-side,`);
    for (const d of [...DEVICES.map(([, , dev]) => dev), { w: 1100, h: 480, pointer: 'coarse' as const }]) {
      expect(matches(SPREAD_MEDIA, d), JSON.stringify(d)).toBe(!matches(SPREAD_COLUMN_MEDIA, d));
    }
  });
});

// Блоки ≤340 (320–340): каскад по исходникам — блок стоит после ≤640/≤767, иначе их правило перебьёт его.
describe('узкие экраны ≤340: свой коллаж первого экрана и кегль вопроса теста схем', () => {
  const read = (f: string) => parseRules(toPx(fs.readFileSync(path.join(SRC, 'styles', f), 'utf8')));
  /** Значение свойства у селектора по каскаду: последнее объявление среди правил с выполненным медиа. */
  const pick = (rules: Rule[], sel: string, prop: string, d: Device) => rules
    .filter((r) => r.selectors.includes(sel) && (!r.media || matches(r.media, d)))
    .flatMap((r) => [...r.body.matchAll(new RegExp(`(?:^|;)\\s*${prop}:\\s*([^;]+)`, 'g'))].map((m) => m[1].trim()))
    .at(-1);
  const at = (w: number): Device => ({ w, h: 700, pointer: w < 768 ? 'coarse' : 'fine' });
  const hero = read('product-landing-hero.css');
  const shown = (rules: Rule[], w: number) =>
    ['wide', 'narrow', 'xs'].filter((k) => pick(rules, `.pl2-hero-collage--${k}`, 'display', at(w)) !== 'none');

  it.each<[number, string]>([[320, 'xs'], [340, 'xs'], [341, 'narrow'], [375, 'narrow'], [640, 'narrow'], [641, 'wide'], [1000, 'narrow'], [1280, 'wide']])(
    'коллаж на %ipx — один холст %s', (w, k) => {
      expect(shown(hero, w)).toEqual([k]);
    });

  it('контрольный образец: без блока ≤340 на 320 виден узкий холст — тот, что уходил под мокап', () => {
    expect(shown(hero.filter((r) => !r.media.includes('340px')), 320)).toEqual(['narrow']);
  });

  it('вопрос теста: 20px на 320–340, 22px до 767, 26px на компьютере', () => {
    const ysq = read('schema-library.css');
    expect([320, 340, 341, 767, 1280].map((w) => pick(ysq, '.ss-q-text', 'font-size', at(w)))).toEqual(['20px', '20px', '22px', '22px', '26px']);
  });
});

// Строка пути: `.tcp-status-line { nowrap }` живёт в другом чанке, поэтому перенос пишется двумя классами.
it('кабинет, путь на телефоне: статус и действия — своими строками, действия переносятся', () => {
  const phone = parseRules(fs.readFileSync(path.join(SRC, 'styles', 'therapist-tabs.css'), 'utf8')).filter((r) => isPhone(r.media));
  const get = (sel: string) => phone.filter((r) => r.selectors.includes(sel)).map((r) => r.body).join(';');
  expect(get('.tcp-status-line.pl-status-line')).toMatch(/flex-wrap:\s*wrap/);
  expect(get('.pl-status-line > .tcp-status-info')).toMatch(/flex:\s*1 1 100%/);
  expect(get('.pl-status-line > .tcp-head-actions')).toMatch(/flex:\s*1 1 100%.*flex-wrap:\s*wrap/);
});

// Визитка (plaque.css): телефон без медиа-запросов — раскладка держится на flex-wrap с базовой шириной.
describe('визитка: на телефоне подпись над ответом, фото под кнопкой записи', () => {
  const rules = parseRules(toPx(fs.readFileSync(path.join(SRC, 'styles', 'plaque.css'), 'utf8')));
  const body = (sel: string) => rules.filter((r) => r.selectors.includes(sel)).map((r) => r.body).join(';');
  const basis = (sel: string) => Number(/flex:\s*\d+\s+\d+\s+(\d+)px/.exec(body(sel))?.[1]);
  const PHONE_CONTENT = 390 * 0.9; // 5% полей с каждой стороны

  it('единственный @media — канонический блок телефона; фото и таблица не прячутся', () => {
    expect([...new Set(rules.filter((r) => r.media).map((r) => r.media))].every(isPhone)).toBe(true);
    expect(rules.filter((r) => /display:\s*none/.test(r.body)).flatMap((r) => r.selectors)).toEqual(['.pq-book[hidden]']);
  });

  it('телефон: строка таблицы плотнее, «+» по центру, кнопки записи на всю ширину', () => {
    const phone = rules.filter((r) => isPhone(r.media));
    const get = (sel: string) => phone.filter((r) => r.selectors.includes(sel)).map((r) => r.body).join(';');
    expect(get('.pq-sum')).toMatch(/align-items:\s*center/);
    expect(get('.pq-sum')).toMatch(/padding:\s*10px 0/);
    expect(get('.pq-cta .pq-btn')).toMatch(/width:\s*100%/);
  });

  it('колонка с таблицей шире содержимого телефона, значит фото переносится под неё', () => {
    expect(body('.pq-main')).toMatch(/flex-wrap:\s*wrap/);
    expect(basis('.pq-col')).toBeGreaterThan(PHONE_CONTENT);
    expect(basis('.pq-photo')).toBeLessThanOrEqual(PHONE_CONTENT);
  });

  it('высота «Записи» в экран выключается ровно там, где фото переносится под колонку', () => {
    const columnGap = Number(/gap:\s*\d+px\s+(\d+)px/.exec(body('.pq-main'))?.[1]);
    const wrapBelow = (basis('.pq-col') + columnGap + basis('.pq-photo')) / 0.9; // 5% полей с каждой стороны
    const off = Number(/min-height:\s*min\(.*\(100vw - (\d+)px\) \* 9999/.exec(body('.pq-book'))?.[1]);
    expect(off).toBe(wrapBelow);
  });

  it('подпись строки (170) и ответ (200) вместе не влезают в телефон, значит подпись встаёт над ответом', () => {
    expect(body('.pq-sum-text')).toMatch(/flex-wrap:\s*wrap/);
    const gap = 24;
    const signAndPad = 16 + 18; // знак «+» и зазор до него
    expect(basis('.pq-label') + basis('.pq-answer') + gap).toBeGreaterThan(PHONE_CONTENT - signAndPad);
  });
});
