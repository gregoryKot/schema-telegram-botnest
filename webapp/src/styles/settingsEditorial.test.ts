// @vitest-environment node
// «Настройки» в журнальном стиле (владелец 2026-11-25: «на треть экрана и смахивают на айос»). CSS в jsdom не
// исполняется — сверяем исходники: тумблер не капсула, лист на компьютере не узкая колонка, в разделах листа
// нет шеврона «›», контурных кнопок-коробок и чипов выбора.
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { parseRules } from './cssRules.test-helpers';

const read = (p: string) => readFileSync(join(__dirname, p), 'utf8');
const body = (css: string, sel: string, media = '') =>
  parseRules(css).filter((r) => r.media.includes(media) && (media || !r.media) && r.selectors.includes(sel)).map((r) => r.body).join(';');

describe('тумблер .ds-switch — журнальная отметка, не iOS-капсула', () => {
  const css = read('cabinet.css');
  it('квадрат по шкале радиусов, не капсула 44×24', () => {
    const sw = body(css, '.ds-switch');
    expect(sw).toContain('border-radius: var(--r-4)');
    expect(sw).toMatch(/width: 22px; height: 22px/);
  });
  it('ручка — галка (уголок рамок), а не круглая точка, видна только у включённого', () => {
    const knob = body(css, '.ds-switch-knob');
    expect(knob).not.toContain('50%');
    expect(knob).toContain('opacity: 0');
    expect(body(css, '.ds-switch[aria-checked="true"] .ds-switch-knob')).toContain('opacity: 1');
  });
  it('зона нажатия 44×44: ::before выходит на 11px за рамку 22', () => {
    expect(body(css, '.ds-switch::before')).toContain('inset: -11px');
  });
});

describe('лист «Настройки» на компьютере — колонка листов рядом с оглавлением, раздел — цветной лист', () => {
  const css = read('settings-nav.css') + read('sheet-settings.css');
  it('колонка не 680/560: на ≥1024 потолок не уже 760 (макет v2 пачки 3), вне компьютера потолка нет', () => {
    expect(css).not.toMatch(/max-width:\s*(680|560)px/);
    const cap = body(css, '.settings-content-inner', 'min-width: 1024px').match(/max-width:\s*(\d+)px/);
    expect(Number(cap?.[1])).toBeGreaterThanOrEqual(760);
  });
  it('раздел — лист бумаги своего оттенка со скруглением по шкале, без разворота 1:2', () => {
    expect(body(css, '.pp-paper.st-section')).toContain('border-radius: var(--r-16)');
    expect(read('../components/settingsSheet/ui.tsx')).toContain('st-section pp-paper');
    expect(read('../components/settingsSheet/ui.tsx')).not.toContain('ds-spread');
  });
  it('оглавление без плашек: активный пункт — черта акцента, наведение не красит фон', () => {
    expect(body(css, '.settings-sidenav-item[aria-current]')).toContain('var(--accent)');
    expect(css).not.toMatch(/settings-sidenav-item[^{]*:hover\s*\{[^}]*background:\s*var/);
  });
  it('«что это?» — зона 44 по высоте, без кружка-рамки', () => {
    const help = body(css, '.st-help');
    expect(help).toContain('min-height: 44px');
    expect(help).not.toMatch(/border-radius|border: 1px/);
  });
});

describe('разворот ds-spread — один примитив для «Настроек» и экранов (К23)', () => {
  const spread = read('ds-spread.css');
  it('на ≥1024 две колонки 1fr/2fr; вне компьютера правила сетки нет', () => {
    expect(body(spread, '.ds-spread', 'min-width: 1024px')).toContain('grid-template-columns: minmax(0, 1fr) minmax(0, 2fr)');
    expect(body(spread, '.ds-spread')).toBe('');
  });
  it('текст для чтения — не шире 65ch', () => {
    expect(body(spread, '.ds-prose')).toContain('max-width: 65ch');
  });
  // «Ещё» — одна колонка 720 с заголовком над списком: в развороте левая половина стояла пустой.
  it('«Терапия» и вход в тест на схемы берут примитив, своей сетки 1fr/2fr не держат; «Ещё» — без разворота', () => {
    expect(read('../sections/MoreSection.tsx')).not.toContain('ds-spread');
    expect(read('../components/therapy/TherapyCardFrame.tsx')).toContain('th-card ds-spread');
    expect(read('../components/ysq/YsqIntro.tsx')).toContain('ss-intro ds-spread');
    const own = ['settings-nav.css', 'sheet-settings.css', 'client-more.css', 'therapy-bridge.css', 'therapist-concept.css', 'schema-library.css'].filter((f) => /minmax\(0, 1fr\) minmax\(0, 2fr\)/.test(read(f)));
    expect(own).toEqual([]);
  });
});

describe('разделы листа без iOS-примет', () => {
  const dir = join(__dirname, '../components/settingsSheet');
  const sources = readdirSync(dir).filter((f) => f.endsWith('.tsx') && !f.includes('.test') && !/AboutSheet/.test(f));
  it.each(sources)('%s: ни шеврона «›», ни кнопки-коробки во всю ширину, ни чипа выбора', (f) => {
    const src = readFileSync(join(dir, f), 'utf8');
    expect(src).not.toMatch(/ds-chev\b/);
    expect(src).not.toMatch(/ds-btn--secondary(?! st-btn-danger is-solid)/); // исключение — залитая «опасная»
    expect(src).not.toMatch(/st-btn-danger(?! is-solid)|\bst-block\b/);
    expect(src).not.toMatch(/<SignChip\b|ds-chip/);
  });
  it('контроль: список включает разделы с кнопками, окна и подэкраны выбора', () => {
    expect(sources).toEqual(expect.arrayContaining(['PartnerSection.tsx', 'NotificationsSection.tsx', 'ui.tsx',
      'SubViews.tsx', 'ExportSummaryModal.tsx', 'YsqDataDeleteButton.tsx', 'DataSection.tsx']));
  });
  it('контроль: шаблон ловит прежнюю коробку окна и чип часа', () => {
    expect('ds-btn ds-btn--secondary st-block st-modal-close').toMatch(/ds-btn--secondary(?! st-btn-danger is-solid)/);
    expect('ds-chip ds-chip--toggle pa-chip').toMatch(/<SignChip\b|ds-chip/);
  });
});

describe('подэкран «Время уведомления» — сетка подписей между линиями', () => {
  const css = read('sheet-settings.css');
  it('ячейка часа без рамки-коробки и фона, только линия снизу; зона ≥44', () => {
    const cell = body(css, '.st-hours-cell');
    expect(cell).toContain('border: none');
    expect(cell).toContain('background: none');
    expect(cell).toContain('border-bottom: 1px solid var(--panel-line)');
    expect(cell).not.toMatch(/border-radius/);
    expect(Number(cell.match(/min-height:\s*(\d+)px/)?.[1])).toBeGreaterThanOrEqual(44);
  });
  it('выбранный час — начертание, не заливка', () => {
    const on = body(css, ".st-hours-cell[aria-pressed='true']");
    expect(on).toContain('font-weight: 700');
    expect(on).not.toMatch(/background/);
  });
});
