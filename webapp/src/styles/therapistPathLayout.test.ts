// @vitest-environment node
// Раскладка «По фазам» по исходникам css: лента блоков, две колонки с 1024, строка пункта по ширине списка, меню не шире экрана.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { parseRules } from './cssRules.test-helpers';

const read = (f: string) => parseRules(fs.readFileSync(path.resolve(__dirname, f), 'utf8'));
const pathCss = read('therapist-path.css');
const tabsCss = read('therapist-tabs.css');
const body = (rules: ReturnType<typeof parseRules>, sel: string, media: (m: string) => boolean) =>
  rules.filter((r) => r.selectors.includes(sel) && media(r.media)).map((r) => r.body).join(';');

describe('«По фазам»: раскладка', () => {
  it('лента — колонка блоков между линиями, без сетки и горизонтальной прокрутки', () => {
    const track = pathCss.filter((r) => r.selectors.includes('.ph-track')).map((r) => r.body).join(';');
    expect(track).toMatch(/flex-direction:\s*column/);
    expect(track).not.toMatch(/grid|overflow-x|nowrap/);
    expect(pathCss.some((r) => r.media.startsWith('@container ph'))).toBe(false);
  });

  it('фаза свёрнута, пока не раскрыта, на любой ширине', () => {
    expect(body(pathCss, '.ph-card:not(.is-open) .ph-body', (m) => m === '')).toMatch(/display:\s*none/);
  });

  it('вкладка занимает рамку кабинета; с 1024 план и боковая колонка — 7fr и 5fr', () => {
    expect(body(pathCss, '.ds-page.pl-page', (m) => m === '')).toMatch(/max-width:\s*var\(--tk-max\)/);
    expect(body(pathCss, '.pl-cols:has(> .pl-side)', (m) => m.includes('min-width: 1024px'))).toMatch(/7fr\)\s*minmax\(0,\s*5fr\)/);
  });

  it('строка пункта: текст сжимается, статус и действия справа', () => {
    expect(body(tabsCss, '.pl-body', (m) => m === '')).toMatch(/min-width:\s*0/);
    expect(body(tabsCss, '.pl-acts', (m) => m === '')).toMatch(/margin-left:\s*auto/);
  });

  it('статус — тап-зона 44 через ::before; на телефоне точка скрыта, статус — в «⋯», на компьютере пунктов статуса в «⋯» нет', () => {
    expect(body(tabsCss, '.pl-status::before', (m) => m === '')).toMatch(/inset:\s*-12px/);
    expect(body(tabsCss, '.pl-status', (m) => m.includes('max-width: 767px'))).toMatch(/display:\s*none/);
    expect(body(tabsCss, '.ds-menu.pl-menu .pl-menu-phone', (m) => m.includes('min-width: 768px'))).toMatch(/display:\s*none/);
  });

  it('меню «В фазу…» — по содержимому и не шире экрана', () => {
    const menu = body(tabsCss, '.ds-menu.pl-menu', (m) => m === '');
    expect(menu).toMatch(/width:\s*max-content/);
    expect(menu).toMatch(/max-width:\s*min\(\d+px,\s*calc\(100vw - 16px\)\)/);
  });
});
