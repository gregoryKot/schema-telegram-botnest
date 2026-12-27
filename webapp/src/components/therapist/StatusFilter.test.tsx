// @vitest-environment jsdom
// Фильтр состояния на «Клиентах»: вкладки LineTabs с числом клиентов, а не коробки-чипы.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { StatusFilter } from './StatusFilter';

afterEach(cleanup);
const COUNTS = { all: 6, attention: 2, today: 3, virtual: 1 };

describe('StatusFilter', () => {
  it('tablist «Состояние клиента»: выбранный — aria-selected, у вкладки число, без чипов ds-chip', () => {
    const { container } = render(<StatusFilter value="attention" onChange={vi.fn()} counts={COUNTS} />);
    expect(screen.getByRole('tablist', { name: 'Состояние клиента' })).toBeTruthy();
    const selected = screen.getAllByRole('tab').filter((t) => t.getAttribute('aria-selected') === 'true');
    expect(selected.map((t) => t.textContent)).toEqual(['Внимание2']);
    expect(container.querySelector('.ds-chip')).toBeNull();
  });

  it('тап и стрелка выбирают статус', () => {
    const onChange = vi.fn();
    render(<StatusFilter value="all" onChange={onChange} counts={COUNTS} />);
    fireEvent.click(screen.getByRole('tab', { name: /^Без приложения/ }));
    expect(onChange).toHaveBeenLastCalledWith('virtual');
    fireEvent.keyDown(screen.getByRole('tab', { name: /^Все/ }), { key: 'ArrowRight' });
    expect(onChange).toHaveBeenLastCalledWith('attention');
  });

  it('клиенты ещё грузятся — вместо числа плашка, а не ноль', () => {
    const { container } = render(<StatusFilter value="all" onChange={vi.fn()} counts={null} />);
    expect(screen.getAllByRole('tab').map((t) => t.textContent)).toEqual(['Все', 'Внимание', 'Сегодня', 'Без приложения']);
    expect(container.querySelectorAll('.lt-count-wait').length).toBe(4);
  });
});
