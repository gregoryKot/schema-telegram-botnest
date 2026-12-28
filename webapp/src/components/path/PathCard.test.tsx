// @vitest-environment jsdom
// Полоска «Мой путь»: номер и название шага из расчёта, пока грузится — без чужого шага.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { PathCard } from './PathCard';

afterEach(cleanup);

describe('PathCard', () => {
  it('шаг 2: название, пять отрезков, два закрашены; тап открывает «Мой путь»', () => {
    const onOpen = vi.fn();
    const { container } = render(<PathCard step={2} pending={false} onOpen={onOpen} />);
    expect(screen.getByText(/шаг 2 из 5/)).toBeTruthy();
    expect(screen.getByText('Разбираю трудный момент')).toBeTruthy();
    expect(container.querySelectorAll('.pt-seg > span')).toHaveLength(5);
    expect(container.querySelectorAll('.pt-seg > .is-on')).toHaveLength(2);
    fireEvent.click(screen.getByRole('button'));
    expect(onOpen).toHaveBeenCalled();
  });

  it('грузится — скелетон без номера шага', () => {
    const { container } = render(<PathCard step={null} pending onOpen={vi.fn()} />);
    expect(screen.queryByRole('button')).toBeNull();
    expect(container.textContent).toBe('');
  });

  it('шаги пройдены', () => {
    render(<PathCard step="done" pending={false} onOpen={vi.fn()} />);
    expect(screen.getByText('Шаги пройдены')).toBeTruthy();
  });
});
