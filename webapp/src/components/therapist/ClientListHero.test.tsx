// @vitest-environment jsdom
// Шапка «Клиенты» (#1840, П1): счётчики строкой, нулевые не пишутся; одна залитая «+ Новый клиент»,
// при открытой форме — тихая (у формы своя главная «Создать»).
import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { ClientListHero } from './ClientListHero';

const counts = (total: number, sessions = 0, attention = 0) => ({ total, sessions, attention });

describe('ClientListHero', () => {
  it('без клиентов счётчиков нет; нули встреч и внимания не пишутся; «требует/требуют» по числу', () => {
    const { rerender, container } = render(<ClientListHero counts={counts(0)} formVisible={false} onToggle={() => {}} />);
    expect(container.querySelector('.tc-counts')).toBeNull();
    rerender(<ClientListHero counts={counts(4)} formVisible={false} onToggle={() => {}} />);
    expect(container.querySelector('.tc-counts')?.textContent).toBe('4 в работе');
    rerender(<ClientListHero counts={counts(4, 2, 1)} formVisible={false} onToggle={() => {}} />);
    expect(container.querySelector('.tc-counts')?.textContent).toBe('4 в работе2 встречи сегодня1 требует внимания');
    rerender(<ClientListHero counts={counts(9, 5, 3)} formVisible={false} onToggle={() => {}} />);
    expect(container.querySelector('.tc-count-warn')?.textContent).toBe('3 требуют внимания');
  });
  it('кнопка зовёт onToggle и отражает открытую форму; залитая только при закрытой форме', () => {
    const onToggle = vi.fn();
    const { rerender } = render(<ClientListHero counts={counts(1)} formVisible={false} onToggle={onToggle} />);
    const btn = () => screen.getByRole('button', { name: /Новый клиент/ });
    expect(btn().className).toContain('ds-btn--lg');
    fireEvent.click(btn());
    expect(onToggle).toHaveBeenCalledTimes(1);
    rerender(<ClientListHero counts={counts(1)} formVisible onToggle={onToggle} />);
    expect(btn().getAttribute('aria-expanded')).toBe('true');
    expect(btn().className).toContain('ds-btn--secondary');
  });
});
