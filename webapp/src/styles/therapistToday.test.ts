// @vitest-environment node
// «Сегодня» терапевта (#906, #1840): подписи на бумаге красятся токенами для бумаги, а не --on-panel-* (токены тёмной подложки).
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
  it('подпись счётчиков красится var(--text-sub): на бумаге --text-faint ниже 4.5:1 (ревью r1, L6)', () => {
    expect(rule(desk, '.tt-counts')).toContain('color: var(--text-sub)');
  });

});

// QA 2026-11: имя в «Активности клиентов» на телефоне шло в 12 строк по ~38px —
// трек спарклайна minmax(48px, 120px) добирал 120 раньше доли 1fr имени, а
// overflow-wrap: anywhere рвал имя посреди слова. b29: плотная строка активности —
// одной строкой с многоточием, строки сессий и внимания — до двух строк по словам.
describe('therapist-today.css: имена в строках (QA 2026-11, b29)', () => {
  it('имя в «Активности» — то же .tt-name (до двух строк), а не одна строка с многоточием (ревью r1, L4)', () => {
    const rows = readFileSync(join(__dirname, '../sections/TherapistTodayLists.tsx'), 'utf8');
    expect(rows).toContain('className="tt-name tt-act-name"');
    expect(css).not.toMatch(/\.tt-act-name[^{]*\{[^}]*nowrap/);
    expect(css).not.toMatch(/overflow-wrap:\s*anywhere/);
  });
  it('.tt-name — до двух строк, многоточие только на третьей', () => {
    const d = rule(desk, '.tt-name');
    expect(d).toContain('-webkit-line-clamp: 2');
    expect(d).toContain('overflow: hidden');
    expect(d).not.toContain('white-space: nowrap');
  });
  it('колонка «имя + подпись» в сетке строки — min-width: 0', () => {
    expect(rule(desk, '.tt-who')).toContain('min-width: 0');
  });
  it('на телефоне полоски активности уходят, имени отдаётся остаток (макет 2)', () => {
    expect(rule(phone, '.tt-act')).toContain('grid-template-columns: 32px minmax(0, 1fr) 52px');
    expect(phone).toMatch(/\.tt-act > \.tt-spark \{ display: none; \}/);
  });
});

// #1840, П2 (макет 2): без белых коробок — строки лежат на бумаге между линиями, у листа сессий одна залитая кнопка.
describe('therapist-today.css: строки без белых вставок', () => {
  it('ни одно правило не красит фон в --surface', () => {
    expect(css).not.toMatch(/background:\s*var\(--surface\)/);
  });
  it('строки сессий и списков — между линиями', () => {
    expect(rule(desk, '.tt-session')).toContain('border-top: 1px solid');
    expect(rule(desk, '.tt-row')).toContain('border-bottom: 1px solid var(--paper-sunk)');
  });
  it('кнопка листа сессий — по тексту на компьютере, во всю ширину на телефоне', () => {
    expect(desk).toMatch(/\.ds-btn\.tt-open \{ align-self: flex-start;/);
    expect(desk).toMatch(/\.ds-btn\.tt-open \{ width: auto; \}/);
    expect(rule(phone, '.ds-btn.tt-open')).toContain('align-self: stretch');
  });
});
