// @vitest-environment jsdom
// Пока список грузится, силуэт карточки — по форме открытой вкладки, а не всегда «Обзор».
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { ClientCardFallback } from './ClientCardFallback';
import type { ClientTab } from './clientSheetTypes';
import { ClientLoadFailed } from './ClientLoadFailed';

afterEach(cleanup);
const loading = (tab?: ClientTab) => render(<ClientCardFallback state="loading" tab={tab} onBack={vi.fn()} onRetry={vi.fn()} />).container;

describe('ClientCardFallback: загрузка', () => {
  it('«Обзор» — свой силуэт', () => {
    expect(loading('overview').querySelector('.ov-seq--skel')).toBeTruthy();
  });
  it.each([
    ['sessions', '.sks-tab--sessions'],
    ['tasks', '.sks-tab--tasks'],
    ['ysq', '.sks-tab--test'],
    ['client_notes', '.sks-tab-filters'],
    ['mode_map', '.sks-map-pal'],
    ['plan', '.sks-plan-sheet'],
  ])('вкладка %s — силуэт по форме своего экрана', (tab, mark) => {
    const c = loading(tab);
    expect(c.querySelector('.ov-seq--skel')).toBeNull();
    expect(c.querySelector(mark)).toBeTruthy();
  });
});

describe('ClientLoadFailed', () => {
  it('у «Записей» ряд отбора остаётся: «—» вместо чисел, «Все» выбрана, вкладки не нажимаются', () => {
    const c = render(<ClientLoadFailed tab="client_notes" onRetry={vi.fn()} />).container;
    const tabs = [...c.querySelectorAll<HTMLButtonElement>('[role="tab"]')];
    expect(tabs[0].textContent).toBe('Все—');
    expect(tabs[0].getAttribute('aria-selected')).toBe('true');
    expect(tabs.every((t) => t.disabled)).toBe(true);
  });
  it('плашка называет открытый раздел', () => {
    for (const [tab, title] of [['client_notes', 'Записи клиента не загрузились.'], ['ysq', 'Тест не загрузился.'], ['overview', 'Карточка клиента не загрузилась.']] as const) {
      const { container, unmount } = render(<ClientLoadFailed tab={tab} onRetry={vi.fn()} />);
      expect(container.querySelector('[role="alert"]')?.textContent?.replace(/\s/g, ' ')).toContain(title);
      unmount();
    }
  });
  it('на других вкладках ряда нет', () => {
    expect(render(<ClientLoadFailed tab="overview" onRetry={vi.fn()} />).container.querySelector('[role="tab"]')).toBeNull();
  });
});
