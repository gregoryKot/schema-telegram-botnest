// @vitest-environment jsdom
// Цены: сбой загрузки — ошибка с повтором, а не пустой список.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { PricesManager } from './PricesManager';
import { SubPricesManager } from './SubPricesManager';

const { api, reportClientError } = vi.hoisted(() => ({
  api: { adminGetPrices: vi.fn(), adminGetSubPrices: vi.fn() },
  reportClientError: vi.fn(),
}));
vi.mock('../../api', () => ({ api, reportClientError }));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('цены: сбой загрузки', () => {
  it('сессии: ошибка с отчётом, повтор → строки', async () => {
    api.adminGetPrices.mockRejectedValueOnce(new Error('500')).mockResolvedValue([
      { type: 'SESSION_50', label: 'Сессия', durationMin: 50, price: 4000, prices: { RUB: 4000, ILS: 200, EUR: 65, USD: 70 }, note: '' },
    ]);
    render(<PricesManager adminKey="k" />);
    expect(await screen.findByText('Цены не загрузились.')).toBeTruthy();
    expect(reportClientError).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByDisplayValue('4000')).toBeTruthy();
    expect(screen.queryByText('Цены не загрузились.')).toBeNull();
  });

  it('подписка: ошибка, повтор → цена', async () => {
    api.adminGetSubPrices.mockRejectedValueOnce(new Error('500')).mockResolvedValue([{ period: 'month', price: 299 }]);
    render(<SubPricesManager adminKey="k" />);
    expect(await screen.findByText('Цены подписки не загрузились.')).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByDisplayValue('299')).toBeTruthy();
  });
});
