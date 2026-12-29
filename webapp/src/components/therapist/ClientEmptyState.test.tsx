// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { ClientEmptyState } from './ClientEmptyState';

afterEach(cleanup);

describe('ClientEmptyState без кнопки и знака', () => {
  it('выбор в children заменяет кнопку, пустого места под знак нет', () => {
    const { container } = render(<ClientEmptyState title="Пусто" text="Выбери тип"><button type="button">Тип</button></ClientEmptyState>);
    expect(screen.getAllByRole('button').map((b) => b.textContent)).toEqual(['Тип']);
    expect(container.querySelector('.tk-empty-art')).toBeNull();
  });

  it('раздел — крупная кнопка, блок на странице — плитка с кнопкой 44', () => {
    const { container, rerender } = render(<ClientEmptyState title="Пусто" text="Текст" action="Добавить" />);
    expect(container.querySelector('.tk-empty--block')).toBeNull();
    expect(container.querySelector('.tk-empty-btn')?.className).toContain('ds-btn--lg');
    rerender(<ClientEmptyState block title="Пусто" text="Текст" action="Добавить" />);
    expect(container.querySelector('.tk-empty--block')).toBeTruthy();
    expect(container.querySelector('.tk-empty-btn')?.className).not.toContain('ds-btn--lg');
  });
});
