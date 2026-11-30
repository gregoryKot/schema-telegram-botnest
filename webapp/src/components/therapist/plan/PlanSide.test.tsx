// @vitest-environment jsdom
import { describe, it, expect } from 'vitest';
import { render, screen } from '@testing-library/react';
import { PlanSide } from './PlanSide';

describe('PlanSide', () => {
  it('нет данных о работе — текст-заглушка, без строк и без старта пути', () => {
    render(<PlanSide items={[]} work={new Map()} path={null} />);
    expect(screen.getByText(/Пока пусто/)).toBeTruthy();
    expect(screen.queryByText(/работали/)).toBeNull();
    expect(screen.queryByRole('button', { name: 'Изменить старт' })).toBeNull();
  });
});
