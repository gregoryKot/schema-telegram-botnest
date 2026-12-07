// @vitest-environment node
// Раскладка «По фазам» по исходникам css: сетка листов фаз, строка пункта, меню не шире экрана.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parseRules } from './cssRules.test-helpers';

const read = (f: string) => parseRules(fs.readFileSync(path.resolve(__dirname, f), 'utf8'));
const pathCss = read('therapist-path.css');
const tabsCss = read('therapist-tabs.css');
const blankCss = read('therapist-blank.css');
const body = (rules: ReturnType<typeof parseRules>, sel: string, media: (m: string) => boolean) =>
  rules.filter((r) => r.selectors.includes(sel) && media(r.media)).map((r) => r.body).join(';');

describe('«По фазам»: раскладка', () => {
  it('листы фаз — сетка, в одну колонку на узком экране; без горизонтальной прокрутки', () => {
    const sheets = body(pathCss, '.ph-sheets', (m) => m === '');
    expect(sheets).toMatch(/display:\s*grid/);
    expect(sheets).toMatch(/auto-fit,\s*minmax\(240px/);
    expect(sheets).not.toMatch(/overflow-x|nowrap/);
  });

  it('лист фазы — кнопка с зоной нажатия ≥44, выбранная чужая фаза обведена', () => {
    expect(body(pathCss, '.ph-sheet-pick', (m) => m === '')).toMatch(/min-height:\s*44px/);
    expect(body(pathCss, '.ph-sheet.is-picked', (m) => m === '')).toMatch(/box-shadow/);
  });

  it('строка пункта: текст сжимается (в BlankRow), статус — тап-зона 44 через ::before', () => {
    expect(body(tabsCss, '.pl-text', (m) => m === '')).toMatch(/overflow-wrap:\s*anywhere/);
    expect(body(tabsCss, '.pl-status::before', (m) => m === '')).toMatch(/inset:\s*-12px/);
  });

  it('строка без знака слева с действиями: на телефоне название на всю ширину, срок и действия — одной линией ниже', () => {
    const phone = (m: string) => m.includes('max-width: 767px');
    expect(body(blankCss, '.tcp-row--nolead.tcp-row--acts', phone)).toMatch(/minmax\(0,\s*1fr\)\s*auto/);
    expect(body(blankCss, '.tcp-row--nolead.tcp-row--acts > :first-child', phone)).toMatch(/grid-column:\s*1\s*\/\s*-1/);
    expect(body(blankCss, '.tcp-row--nolead.tcp-row--acts > .tcp-row-acts', phone)).toMatch(/grid-column:\s*2/);
  });

  it('меню «В фазу…» — по содержимому и не шире экрана', () => {
    const menu = body(tabsCss, '.ds-menu.pl-menu', (m) => m === '');
    expect(menu).toMatch(/width:\s*max-content/);
    expect(menu).toMatch(/max-width:\s*min\(\d+px,\s*calc\(100vw - 16px\)\)/);
  });
});
