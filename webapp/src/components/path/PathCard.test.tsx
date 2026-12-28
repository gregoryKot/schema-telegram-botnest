// @vitest-environment jsdom
// Полоска «Мой путь»: пока грузится — без чужого шага, в конце — «пройдены» (шаг 2 — в TodaySection.test).
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { PathCard } from './PathCard';

afterEach(cleanup);

describe('PathCard', () => {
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
