// @vitest-environment node
// Раскладка «Плана работы» по исходникам css: зоны нажатия листа сессии, меню не шире экрана.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parseRules } from './cssRules.test-helpers';

const read = (f: string) => parseRules(fs.readFileSync(path.resolve(__dirname, f), 'utf8'));
const tabsCss = read('therapist-tabs.css');
const sessionCss = read('therapist-plan-session.css');
const blankCss = read('therapist-blank.css');
const body = (rules: ReturnType<typeof parseRules>, sel: string, media: (m: string) => boolean) =>
  rules.filter((r) => r.selectors.includes(sel) && media(r.media)).map((r) => r.body).join(';');

describe('«План работы»: раскладка', () => {
  it('лист сессии: галочка и «×» — 44×44, колонки на телефоне в одну', () => {
    expect(body(sessionCss, '.ps-check', (m) => m === '')).toMatch(/width:\s*44px.*min-height:\s*44px/);
    expect(body(sessionCss, '.ps-x', (m) => m === '')).toMatch(/width:\s*44px.*height:\s*44px/);
    expect(body(sessionCss, '.ps-cols', (m) => m.includes('max-width: 767px'))).toMatch(/grid-template-columns:\s*minmax\(0,\s*1fr\)/);
    expect(body(sessionCss, '.ps-row-main', (m) => m === '')).toMatch(/overflow-wrap:\s*anywhere/);
  });

  it('строка без знака слева с действиями: на телефоне название на всю ширину, срок и действия — одной линией ниже', () => {
    const phone = (m: string) => m.includes('max-width: 767px');
    expect(body(blankCss, '.tcp-row--nolead.tcp-row--acts', phone)).toMatch(/minmax\(0,\s*1fr\)\s*auto/);
    expect(body(blankCss, '.tcp-row--nolead.tcp-row--acts > :first-child', phone)).toMatch(/grid-column:\s*1\s*\/\s*-1/);
    expect(body(blankCss, '.tcp-row--nolead.tcp-row--acts > .tcp-row-acts', phone)).toMatch(/grid-column:\s*2/);
  });

  it('меню «В фазу…» — по содержимому, не шире экрана и выше нижней панели', () => {
    const menu = body(tabsCss, '.ds-menu.pl-menu', (m) => m === '');
    expect(menu).toMatch(/width:\s*max-content/);
    expect(menu).toMatch(/z-index:\s*51/);
    expect(menu).toMatch(/max-width:\s*min\(\d+px,\s*calc\(100vw - 16px\)\)/);
  });
});
