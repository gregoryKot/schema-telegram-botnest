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
  it('«Задания» — листы со строками', () => {
    const c = loading('tasks');
    expect(c.querySelector('.sks-brief-who')).toBeNull();
    expect(c.querySelectorAll('.sks-leaf').length).toBeGreaterThan(0);
  });
});
