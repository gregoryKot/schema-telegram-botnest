// @vitest-environment jsdom
// Пока список грузится, силуэт карточки: шапка и тихая плитка, на второй вход — экран прошлого раза (Ghost.test.tsx).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { ClientCardFallback } from './ClientCardFallback';
import type { ClientTab } from './clientSheetTypes';
import { ClientLoadFailed } from './ClientLoadFailed';

afterEach(cleanup);
const loading = (tab?: ClientTab) => render(<ClientCardFallback state="loading" tab={tab} onBack={vi.fn()} onRetry={vi.fn()} />).container;

describe('ClientCardFallback: загрузка', () => {
  it('первый вход: названия вкладок настоящие, вместо содержимого одна тихая плитка', () => {
    const c = loading('tasks');
    expect(c.textContent).toContain('Схемы и план');
    expect(c.textContent).not.toContain('Концептуализация');
    expect(c.querySelectorAll('.sks-neutral')).toHaveLength(1);
  });
  it('внутри «Схем и плана» — и второй ряд вкладок; у «Карт» холст с палитрой', () => {
    const c = loading('mode_map');
    expect(c.textContent).toContain('Концептуализация');
    expect(c.querySelector('.sks-map-pal')).toBeTruthy();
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
