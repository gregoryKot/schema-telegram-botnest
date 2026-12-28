// @vitest-environment jsdom
// Вкладка «Перед сессией» на настоящих текстах: шесть плиток, у каждой есть свой лист; лист открывается по тапу;
// вкладка и раскрытая группа переживают уход со страницы.
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { TherapistGuideSection } from '../TherapistGuideSection';
import { PREP_TILES } from './GuidePrepTiles';
import { GuideReference } from './GuideReference';
import { CABINET_GUIDE_PREP_EVENT, CABINET_GUIDE_SHEET_EVENTS } from '../../../../shared/src/share/analyticsCabinetGuide';

const trackEvent = vi.hoisted(() => vi.fn());
vi.mock('../../api', async (original) => {
  const real = await original<typeof import('../../api')>();
  return { ...real, api: { ...real.api, trackEvent } };
});

const SLOW = { timeout: 30_000 };
const mount = () => render(<MemoryRouter><TherapistGuideSection /></MemoryRouter>);
const tab = (name: string) => screen.findByRole('tab', { name }, SLOW);

beforeEach(() => { trackEvent.mockClear(); sessionStorage.clear(); });

describe('«Перед сессией»', () => {
  it('открыта первой: шесть плиток, и каждая открывает свой лист', async () => {
    mount();
    expect((await tab('Перед сессией')).getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('searchbox').getAttribute('placeholder')).toBe('Другая ситуация: опаздывает, болтает…');
    expect(PREP_TILES.map((t) => t.title)).toEqual(['Первая встреча', 'Клиент молчит', 'Клиент злится', 'Клиент просит совета', 'Работа со стульями', 'Что дальше в терапии']);
    expect(PREP_TILES.filter((t) => t.sub.length > 60 || /[\[…]/.test(t.sub))).toEqual([]); // суть — одна короткая фраза, не обрезок листа
    for (const tile of PREP_TILES) {
      const button = screen.getByRole('button', { name: new RegExp(`^${tile.title}`) }); // листа нет в текстах — плитки нет
      expect(button.querySelector('svg'), tile.title).not.toBeNull();
      trackEvent.mockClear();
      fireEvent.click(button);
      const sheet = screen.getByRole('dialog');
      expect(trackEvent.mock.calls.map((c) => c[0])).toEqual([CABINET_GUIDE_PREP_EVENT, CABINET_GUIDE_SHEET_EVENTS[tile.kind as 'note' | 'technique' | 'phase']]);
      fireEvent.click(within(sheet).getByRole('button', { name: 'Закрыть' }));
      expect(screen.queryByRole('dialog')).toBeNull();
    }
  }, 60_000);

  it('вкладка и раскрытая группа помнятся после ухода со страницы; другая вкладка сворачивает', async () => {
    const first = mount();
    fireEvent.click(await tab('Режимы'));
    const group = () => screen.getByRole('button', { name: /^Детские режимы/ });
    fireEvent.click(group());
    first.unmount();
    mount();
    expect((await tab('Режимы')).getAttribute('aria-selected')).toBe('true');
    expect(group().getAttribute('aria-expanded')).toBe('true');
    fireEvent.click(await tab('Схемы'));
    fireEvent.click(await tab('Режимы'));
    expect(group().getAttribute('aria-expanded')).toBe('false');
  }, 60_000);

  it('поиск с «Перед сессией»: вместо плиток выдача, стёрли запрос — плитки на месте', async () => {
    mount();
    await tab('Перед сессией');
    const tile = () => screen.queryByRole('button', { name: /^Первая встреча/ });
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: 'болтает' } });
    expect(tile()).toBeNull();
    expect(document.querySelector('.gr-list')?.textContent).toContain('вместо терапии');
    fireEvent.change(screen.getByRole('searchbox'), { target: { value: '' } });
    expect(tile()).not.toBeNull();
  }, 60_000);

  it('панель из карточки клиента начинает с «Режимов» и память страницы не читает и не пишет', async () => {
    const saved = '{"tab":"schemas","openKey":null}';
    sessionStorage.setItem('guide_view', saved);
    render(<MemoryRouter><GuideReference onRetry={() => {}} /></MemoryRouter>);
    expect((await tab('Режимы')).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(await tab('Техники'));
    expect(sessionStorage.getItem('guide_view')).toBe(saved);
  }, 60_000);

  it('в хранилище не наше — открывается «Перед сессией»', async () => {
    sessionStorage.setItem('guide_view', '{"tab":"old_tab"}');
    mount();
    expect((await tab('Перед сессией')).getAttribute('aria-selected')).toBe('true');
  }, 60_000);
});
