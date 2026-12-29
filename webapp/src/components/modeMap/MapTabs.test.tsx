// @vitest-environment jsdom
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MapTabs } from './MapTabs';

afterEach(cleanup);

const map = (id: number, title: string) => ({ id, title, kind: 'free' as const, updatedAt: '2026-01-01T10:00:00Z' });

describe('MapTabs', () => {
  it('карта — вкладка: выбранная отмечена, полное имя в подсказке, клик отдаёт номер', () => {
    const onPick = vi.fn();
    render(<MapTabs maps={[map(1, 'Первая'), map(2, 'Очень длинное имя второй карты')]} activeId={1} onPick={onPick} />);
    const [first, second] = screen.getAllByRole('tab');
    expect(first.getAttribute('aria-selected')).toBe('true');
    expect(second.getAttribute('title')).toContain('Очень длинное имя второй карты');
    expect(second.querySelector('.mm2-tab-name')?.textContent).toBe('Очень длинное имя второй карты');
    fireEvent.click(second);
    expect(onPick).toHaveBeenCalledWith(2);
  });
});
