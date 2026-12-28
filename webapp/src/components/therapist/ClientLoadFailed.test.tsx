// @vitest-environment jsdom
// Карточка не загрузилась: у «Записей» ряд отбора остаётся на месте, но выбирать нечего.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ClientLoadFailed } from './ClientLoadFailed';

afterEach(cleanup);

describe('ClientLoadFailed', () => {
  it('«Записи»: ряд отбора виден и выключен, «Повторить» работает', () => {
    const retry = vi.fn();
    render(<ClientLoadFailed tab="client_notes" onRetry={retry} />);
    const tabs = screen.getAllByRole('tab') as HTMLButtonElement[];
    // Чисел нет — их место держит «—», и подписи не разъезжаются после «Повторить».
    expect(tabs.map((t) => t.textContent)).toEqual(['Все—', 'Схемы—', 'Режимы—', 'Благодарность—']);
    expect(tabs.map((t) => t.getAttribute('aria-selected'))).toEqual(['true', 'false', 'false', 'false']);
    expect(tabs.every((t) => t.disabled)).toBe(true);
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(retry).toHaveBeenCalledOnce();
  });
  it('другая вкладка — только плашка', () => {
    render(<ClientLoadFailed tab="tasks" onRetry={vi.fn()} />);
    expect(screen.queryByRole('tab')).toBeNull();
    expect(screen.getByRole('alert')).toBeTruthy();
  });
});
