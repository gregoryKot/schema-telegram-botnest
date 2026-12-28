// @vitest-environment jsdom
// Пока список грузится, силуэт карточки — по форме открытой вкладки, а не всегда «Обзор».
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { ClientCardFallback } from './ClientCardFallback';

afterEach(cleanup);
const loading = (tab?: string) => render(<ClientCardFallback state="loading" tab={tab} onBack={vi.fn()} onRetry={vi.fn()} />).container;

describe('ClientCardFallback: загрузка', () => {
  it('«Обзор» — свой силуэт', () => {
    expect(loading('overview').querySelector('.sks-brief-who')).toBeTruthy();
  });
  it('«Задания» — строки с плиткой знака и шаблоны', () => {
    const c = loading('tasks');
    expect(c.querySelector('.sks-brief-who')).toBeNull();
    expect(c.querySelectorAll('.sks-crow').length).toBeGreaterThan(0);
    expect(c.querySelectorAll('.sks-tpl').length).toBe(4);
  });
  it('у каждой вкладки силуэт своей формы, не общие полоски', () => {
    const marks: Record<string, string> = { sessions: '.sks-area', ysq: '.sks-ycard', client_notes: '.sks-filters', plan: '.sks-lead', mode_map: '.sks-canvas' };
    for (const [tab, mark] of Object.entries(marks)) {
      expect(loading(tab).querySelector(`.sks-ov--${tab} ${mark}`), tab).toBeTruthy();
      cleanup();
    }
  });
});
