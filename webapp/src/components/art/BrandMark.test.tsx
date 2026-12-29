// @vitest-environment jsdom
// Знак «Всё по схеме» — один рисунок в четырёх местах (правило №4): React-компонент (токены),
// favicon.svg и PNG (значения, scripts/generate-pwa-icons.mjs), canvas карточек (значения).
// Тест держит, что они не разъедутся: файл favicon.svg — ровно то, что строит модуль знака,
// значения цветов — светлые токены index.css, компонент красит теми же токенами.
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { BrandMark } from './BrandMark';
import { LoginShell } from '../../pages/login/LoginShell';
import { ServicePage } from '../../pages/service/ServicePage';
import {
  ARC, ARC_D, BRAND_HEX, CORE, MARK_FIT, MARK_VIEW, TILE_RX, brandMarkSvg,
} from '../../../../shared/src/share/kit/brandMark';

afterEach(cleanup);

const read = (rel: string) => readFileSync(resolve(__dirname, rel), 'utf8');
const mark = (root: HTMLElement) => root.querySelector('svg[data-brand-mark]')!;

describe('BrandMark', () => {
  it('с плиткой: белая бумага, дуга акцентом и круг вторым цветом, декор скрыт от чтения', () => {
    const svg = mark(render(<BrandMark />).container);
    expect(svg.getAttribute('data-brand-mark')).toBe('tile');
    expect(svg.getAttribute('class')).toBe('light-lock');
    expect(svg.getAttribute('aria-hidden')).toBe('true');
    expect(svg.querySelector('rect')!.getAttribute('rx')).toBe(String(TILE_RX));
    expect(svg.querySelector('rect')!.getAttribute('fill')).toBe('var(--bg)');
    expect(svg.querySelectorAll('path')).toHaveLength(1); // полосы фона больше нет
    expect(svg.querySelector(`path[d="${ARC_D}"]`)!.getAttribute('stroke')).toBe('var(--accent)');
    expect(svg.querySelector('circle')!.getAttribute('fill')).toBe('var(--art-coral)');
  });

  it('размер — из пропа, свой класс встаёт рядом с light-lock', () => {
    const svg = mark(render(<BrandMark size={20} className="x" />).container);
    expect(svg.getAttribute('width')).toBe('20');
    expect(svg.getAttribute('class')).toBe('light-lock x');
  });

  it('вход и служебные страницы показывают знак, а не букву «В»', () => {
    for (const ui of [<LoginShell>x</LoginShell>, <ServicePage look={{ hue: 266, sign: 'limits' }}>x</ServicePage>]) {
      const { container, unmount } = render(ui);
      expect(mark(container)).toBeTruthy();
      expect([...container.querySelectorAll('*')].some((el) => el.textContent === 'В')).toBe(false);
      unmount();
    }
  });
});

describe('favicon.svg и цвета знака — сверка с модулем и токенами', () => {
  it('favicon.svg — ровно знак из модуля (перегенерируй скриптом иконок)', () => {
    expect(read('../../../public/favicon.svg')).toBe(brandMarkSvg());
  });

  it('значения цветов = светлые токены index.css', () => {
    const css = read('../../index.css');
    const token = (name: string) => new RegExp(`--${name}:\\s*(#[0-9a-f]{6});`, 'i').exec(css)?.[1]?.toLowerCase();
    expect(BRAND_HEX.paper).toBe(token('bg'));
    expect(BRAND_HEX.arc).toBe(token('accent'));
    expect(BRAND_HEX.core).toBe(token('art-coral'));
  });
});

describe('геометрия знака', () => {
  it('дуга и круг — в безопасной зоне maskable (круг 80 % холста)', () => {
    const safe = MARK_VIEW * 0.4;
    const { scale, ox, oy } = MARK_FIT;
    const far = (cx: number, cy: number, r: number) =>
      Math.hypot((cx - ox) * scale, (cy - oy) * scale) + r * scale;
    expect(far(ARC.cx, ARC.cy, ARC.r + ARC.width / 2)).toBeLessThanOrEqual(safe);
    expect(far(CORE.cx, CORE.cy, CORE.r)).toBeLessThanOrEqual(safe);
  });
});

describe('bare — без плитки (ревью r1)', () => {
  it('без bare плитка-бумага есть, с bare — нет, дуга и круг остаются', () => {
    const tiled = render(<BrandMark />).container.querySelector('svg')!;
    expect(tiled.querySelector('rect')).not.toBeNull();
    cleanup();
    const bare = render(<BrandMark bare />).container.querySelector('svg')!;
    expect(bare.querySelector('rect')).toBeNull();
    expect(bare.querySelector('circle')).not.toBeNull();
  });

  it('bare не запирает светлую тему: на тёмном листе дуга берёт акцент тёмной темы', () => {
    const svg = render(<BrandMark bare />).container.querySelector('svg')!;
    expect(svg.classList.contains('light-lock')).toBe(false);
    expect(svg.querySelector('path')!.getAttribute('stroke')).toBe('var(--accent)');
  });
});
