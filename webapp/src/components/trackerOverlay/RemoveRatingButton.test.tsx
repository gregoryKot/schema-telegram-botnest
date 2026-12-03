// @vitest-environment jsdom
import { describe, expect, it, vi } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { RemoveRatingButton } from './RemoveRatingButton';

describe('RemoveRatingButton', () => {
  it('есть оценка — кнопка убирает её', () => {
    const onRemove = vi.fn();
    render(<RemoveRatingButton value={6} onRemove={onRemove} />);
    fireEvent.click(screen.getByRole('button', { name: 'Убрать оценку' }));
    expect(onRemove).toHaveBeenCalledOnce();
  });

  it('оценки нет или убрать нечем — кнопки нет', () => {
    const { rerender } = render(<RemoveRatingButton value={0} onRemove={vi.fn()} />);
    expect(screen.queryByRole('button')).toBeNull();
    rerender(<RemoveRatingButton value={6} />);
    expect(screen.queryByRole('button')).toBeNull();
  });
});
