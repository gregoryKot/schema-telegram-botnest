// @vitest-environment jsdom
// Шапка окон входа (b06-entry): белый лист во всю ширину окна без цветной бумаги, знак — на
// лавандовой плашке (ef-art); без надписи заголовок встаёт рядом со знаком (ef-bare).
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { EntryBrand, EntryHead } from './EntryHead';
import { readCss } from '../../styles/cssRules.test-helpers';

afterEach(cleanup);

const hueOf = (el: Element) => (el as HTMLElement).style.getPropertyValue('--h');

describe('EntryHead', () => {
  it('сущность по id: лист с её знаком, заголовок h2; без надписи — ef-bare', () => {
    const { container } = render(<EntryHead look="therapist" title="Открыть доступ терапевту?" sub="Приглашение от терапевта: Анна" />);
    const sheet = container.querySelector('.ef-head > .pa-sheet')!;
    expect(sheet.getAttribute('data-sign')).toBe('talk');
    expect(sheet.className).toContain('ef-art');
    expect(sheet.className).toContain('ef-bare');
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Открыть доступ терапевту?');
    expect(screen.getByText('Приглашение от терапевта: Анна')).toBeTruthy();
  });

  it('с надписью шага — обычный лист: надпись в строке знака, заголовок под ней', () => {
    const { container } = render(<EntryHead look={{ sign: 'limits' }} label="Шаг 2 из 3" title="Данные" />);
    const sheet = container.querySelector('.ef-head > .pa-sheet')!;
    expect(sheet.className).not.toContain('ef-bare');
    expect(sheet.getAttribute('data-sign')).toBe('limits');
    expect(screen.getByText('Шаг 2 из 3').className).toContain('ds-label');
  });

  it('слово длиннее колонки рядом со знаком — ef-long (знак над заголовком на 320), короткие — без него', () => {
    const { container, rerender } = render(<EntryHead look="pair" title="Присоединиться к паре?" />);
    const sheet = () => container.querySelector('.ef-head > .pa-sheet')!;
    expect(sheet().className).toContain('ef-long');
    rerender(<EntryHead look={{}} title="Поддержать проект" />);
    expect(sheet().className).not.toContain('ef-long');
  });

  it('короткое слово заголовка не висит в конце строки: «и» держится со следующим словом (glue)', () => {
    render(<EntryHead look={{ sign: 'limits' }} label="Шаг 2 из 3" title="Данные и конфиденциальность" />);
    expect(screen.getByRole('heading', { level: 2 }).textContent).toBe('Данные и\u00a0конфиденциальность');
  });

  it('своя картинка (знак продукта) вместо знака сущности — в углу листа, скрыта от чтения', () => {
    const { container } = render(<EntryHead look={{}} art={<EntryBrand />} title="Поддержать проект" />);
    const art = container.querySelector('.pa-sheet-art')!;
    expect(art.getAttribute('aria-hidden')).toBe('true');
    expect(art.querySelector('[data-brand-mark="bare"]')).not.toBeNull();
    expect(container.querySelector('.pa-sheet')!.className).toContain('pa-sheet--scene');
  });
});

describe('шапка окна не берёт оттенок бумаги', () => {
  it('у сущности с оттенком нет pp-paper и --h', () => {
    const { container } = render(<>
      <EntryHead look="therapist" title="Открыть доступ терапевту?" />
      <EntryHead look="pair" title="Присоединиться к паре?" />
    </>);
    expect(container.querySelectorAll('.pa-sheet.pa-sheet--window')).toHaveLength(2);
    expect(container.querySelector('.pp-paper')).toBeNull();
    expect(Array.from(container.querySelectorAll<HTMLElement>('*')).filter((el) => hueOf(el))).toEqual([]);
  });

  it('CSS окон входа не красит оттенками, лист окна белый', () => {
    const css = readCss('entry-flows.css');
    expect(css.filter((r) => /oklch\(|var\(--h\)/.test(r.body)).map((r) => r.selectors)).toEqual([]);
    expect(css.find((r) => r.selectors.includes('.pa-sheet.pa-sheet--window'))?.body).toContain('background: var(--surface)');
  });
});
