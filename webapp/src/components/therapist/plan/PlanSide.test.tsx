// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PlanSide } from './PlanSide';

describe('PlanSide', () => {
  it('нет данных о работе и старта пути — колонки нет', () => {
    const { container } = render(<PlanSide items={[]} work={new Map()} path={null} />);
    expect(container.innerHTML).toBe('');
    expect(screen.queryByText('Что делали на сессиях')).toBeNull();
  });
});
