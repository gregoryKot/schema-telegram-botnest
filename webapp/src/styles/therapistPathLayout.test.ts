// @vitest-environment node
// Раскладка «Плана работы» по исходникам css: лента фаз в одну колонку, две колонки вкладки вмещают строку пункта, меню не шире экрана.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parseRules } from './cssRules.test-helpers';

const read = (f: string) => parseRules(fs.readFileSync(path.resolve(__dirname, f), 'utf8'));
const pathCss = read('therapist-path.css');
const tabsCss = read('therapist-tabs.css');
const body = (rules: ReturnType<typeof parseRules>, sel: string, media: (m: string) => boolean) =>
  rules.filter((r) => r.selectors.includes(sel) && media(r.media)).map((r) => r.body).join(';');
const px = (text: string, re: RegExp) => Number(re.exec(text)?.[1] ?? Number.NaN);
const plWide = (m: string) => m.startsWith('@container pl');

/** Строка пункта: текст не уже 260, справа ярлык статуса (~80), «Дать заданием» (~110) и «···» (44), зазоры по 14. */
const TEXT_MIN = 260, ACTS = 80 + 110 + 44 + 3 * 14;

describe('«План работы»: раскладка', () => {
  it('лента фаз — одна колонка сверху вниз, без сетки и горизонтальной прокрутки', () => {
    const track = pathCss.filter((r) => r.selectors.includes('.ph-track')).map((r) => r.body).join(';');
    expect(track).not.toMatch(/display:\s*grid|overflow-x|nowrap/);
    expect(pathCss.some((r) => r.media.startsWith('@container ph'))).toBe(false);
  });

  it('широкая вкладка — две колонки, и в колонке плана (внутри опорного листа) строка пункта встаёт целиком', () => {
    const cols = body(tabsCss, '.pl-cols', plWide);
    const aside = /grid-template-columns:\s*minmax\(0,\s*1fr\)\s*clamp\((\d+)px,\s*(\d+)%,\s*\d+px\)/.exec(cols);
    expect(aside).not.toBeNull();
    const from = px(tabsCss.find((r) => r.media.startsWith('@container pl'))?.media ?? '', /min-width:\s*(\d+)px/);
    const gap = px(cols, /column-gap:\s*(\d+)px/);
    const side = Math.max(Number(aside![1]), from * Number(aside![2]) / 100);
    expect(from - gap - side - 2 * 22).toBeGreaterThanOrEqual(TEXT_MIN + ACTS);
  });

  it('узко — действия пункта переносятся под текст, а не режут его', () => {
    expect(body(tabsCss, '.pl-item', (m) => m === '')).toMatch(/flex-wrap:\s*wrap/);
    expect(body(tabsCss, '.pl-body', (m) => m === '')).toMatch(/flex:\s*1 1 \d+px/);
    expect(body(tabsCss, '.pl-acts', (m) => m === '')).toMatch(/margin-left:\s*auto/);
  });

  it('последний пункт фазы не добавляет пустой отступ', () => {
    expect(body(pathCss, '.ph-items > .pl-item:last-child', (m) => m === '')).toMatch(/padding-bottom:\s*0/);
  });

  it('меню статуса и «···» — по содержимому и не шире экрана', () => {
    const menu = body(tabsCss, '.ds-menu.pl-menu', (m) => m === '');
    expect(menu).toMatch(/width:\s*max-content/);
    expect(menu).toMatch(/max-width:\s*min\(\d+px,\s*calc\(100vw - 16px\)\)/);
  });
});
