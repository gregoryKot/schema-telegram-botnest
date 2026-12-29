// @vitest-environment jsdom
// Сбой «Плана» — одна плашка на оба запроса; «Повторить» перечитывает только упавшие.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { PlanLoadFailed } from './PlanLoadFailed';

afterEach(cleanup);
const show = (pathFailed: boolean, planFailed: boolean) => {
  const path = { failed: pathFailed, reload: vi.fn() };
  const plan = { failed: planFailed, reload: vi.fn() };
  render(<PlanLoadFailed path={path} plan={plan} />);
  return { path, plan };
};

describe('PlanLoadFailed', () => {
  it('упали оба — одна плашка, повтор зовёт оба', () => {
    const { path, plan } = show(true, true);
    expect(screen.getAllByRole('alert')).toHaveLength(1);
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(path.reload).toHaveBeenCalledTimes(1);
    expect(plan.reload).toHaveBeenCalledTimes(1);
  });
  it('упал только путь — план не перечитывается', () => {
    const { path, plan } = show(true, false);
    expect(screen.getByRole('alert').textContent).toMatch(/Не\sудалось\sзагрузить\sпуть/);
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(path.reload).toHaveBeenCalledTimes(1);
    expect(plan.reload).not.toHaveBeenCalled();
  });
  it('всё загрузилось — ничего', () => {
    show(false, false);
    expect(screen.queryByRole('alert')).toBeNull();
  });
});
