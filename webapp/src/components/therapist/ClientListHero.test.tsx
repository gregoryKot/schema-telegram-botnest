// @vitest-environment jsdom
// Шапка «Клиенты»: «6 в работе · 3 встречи сегодня», нулевые не пишутся; компактная акцентная «+ Новый»,
// при открытой форме — тихая (у формы своя главная «Создать»).
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ClientListHero } from './ClientListHero';

const counts = (total: number, sessions = 0) => ({ total, sessions });

describe('ClientListHero', () => {
  it('без клиентов строки нет; ноль встреч не пишется; «встреча/встречи» по числу', () => {
    const { rerender, container } = render(<ClientListHero counts={counts(0)} formVisible={false} onToggle={() => {}} />);
    expect(container.querySelector('.tc-counts')).toBeNull();
    rerender(<ClientListHero counts={counts(4)} formVisible={false} onToggle={() => {}} />);
    expect(container.querySelector('.tc-counts')?.textContent).toBe('4 в работе');
    rerender(<ClientListHero counts={counts(6, 3)} formVisible={false} onToggle={() => {}} />);
    expect(container.querySelector('.tc-counts')?.textContent).toBe('6 в работе\u00a0· 3 встречи сегодня');
  });
  it('кнопка зовёт onToggle и отражает открытую форму; залитая только при закрытой форме', () => {
    const onToggle = vi.fn();
    const { rerender } = render(<ClientListHero counts={counts(1)} formVisible={false} onToggle={onToggle} />);
    const btn = () => screen.getByRole('button', { name: /Новый клиент/ });
    expect(btn().className).not.toContain('ds-btn--secondary');
    fireEvent.click(btn());
    expect(onToggle).toHaveBeenCalledTimes(1);
    rerender(<ClientListHero counts={counts(1)} formVisible onToggle={onToggle} />);
    expect(btn().getAttribute('aria-expanded')).toBe('true');
    expect(btn().className).toContain('ds-btn--secondary');
  });
});
