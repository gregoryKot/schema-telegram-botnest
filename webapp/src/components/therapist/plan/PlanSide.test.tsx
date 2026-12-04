// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PlanSide } from './PlanSide';

describe('PlanSide', () => {
  it('нет данных о работе — блока нет', () => {
    const { container } = render(<PlanSide items={[]} work={new Map()} />);
    expect(container.innerHTML).toBe('');
    expect(screen.queryByText('Что делали на сессиях')).toBeNull();
  });
});
