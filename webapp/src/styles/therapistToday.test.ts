// @vitest-environment node
// «Сегодня» терапевта: строки на бумаге, имена в колонке .tt-who, телефон — упрощённая строка активности.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { PHONE_MEDIA, DESKTOP_MEDIA } from '../utils/phoneLayout';

const css = readFileSync(join(__dirname, 'therapist-today.css'), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
/** Телефонный блок — последний в файле: всё от его заголовка до конца. */
const phone = css.slice(css.indexOf(`@media ${PHONE_MEDIA}`));
const desk = css.slice(0, css.indexOf(`@media ${PHONE_MEDIA}`));
/** Тело первого правила с ровно этим селектором. */
const rule = (src: string, sel: string) =>
  src.match(new RegExp(`(?:^|[}\\s])${sel.replace(/[.-]/g, '\\$&')}\\s*\\{([^}]*)\\}`))?.[1] ?? '';

describe('therapist-today.css: контраст на бумаге', () => {
  it('нет токенов --on-panel-* (их место только на ds-card--panel/--accent)', () => {
    expect(css).not.toMatch(/--on-panel-/);
  });
  it('предупреждение — токеном --warn-ink, не --c-*', () => {
    expect(rule(desk, '.tt-attn .tt-row-sub')).toContain('color: var(--warn-ink)');
    expect(css).not.toMatch(/color:\s*var\(--c-/);
  });
});

// QA 2026-11: имя в «Активности клиентов» на телефоне шло в 12 строк по ~38px — overflow-wrap: anywhere
// рвал имя посреди слова. Имя — до двух строк по словам, колонка .tt-who с min-width: 0.
describe('therapist-today.css: имена в строках', () => {
  it('.tt-name — до двух строк, многоточие только на третьей', () => {
    const d = rule(desk, '.tt-name');
    expect(d).toContain('-webkit-line-clamp: 2');
    expect(d).toContain('overflow: hidden');
    expect(css).not.toMatch(/overflow-wrap:\s*anywhere/);
  });
  it('колонка «имя + подпись» в сетке строки — min-width: 0', () => {
    expect(rule(desk, '.tt-who')).toContain('min-width: 0');
  });
});

describe('therapist-today.css: раскладка', () => {
  it('на телефоне строка активности — аватар, имя, индекс; полоски и давность скрыты', () => {
    expect(rule(phone, '.tt-act')).toContain('grid-template-columns: 36px minmax(0, 1fr) auto');
    expect(phone).toMatch(/\.tt-act \.ds-spark, \.tt-act-status \{ display: none; \}/);
  });
  it('подписи счётчиков: длинные — на компьютере, короткие — на телефоне', () => {
    expect(rule(desk, '.tt-short')).toContain('display: none');
    expect(rule(phone, '.tt-long')).toContain('display: none');
  });
  it('две колонки — только с 1024, под тем же условием, что у главной клиента', () => {
    const at = css.indexOf('@media (min-width: 1024px) and (min-height: 501px), (min-width: 1024px) and (pointer: fine)');
    expect(at).toBeGreaterThan(-1);
    expect(css.slice(at)).toContain('grid-template-columns: repeat(2, minmax(0, 1fr))');
    expect(rule(desk, '.tt-grid')).not.toContain('grid-template-columns');
  });
  it('кнопка листа сессий по тексту на компьютере (под DESKTOP_MEDIA)', () => {
    expect(css).toContain(`@media ${DESKTOP_MEDIA} { .ds-btn.ds-btn--lg.tt-open { width: auto; } }`);
  });
});
