// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';

vi.mock('./analyticsApi', () => ({ analyticsApi: { overview: vi.fn(() => new Promise(() => {})), sections: vi.fn(() => new Promise(() => {})) } }));
import { analyticsApi } from './analyticsApi';
import { AnalyticsSection } from './AnalyticsSection';

afterEach(cleanup);

describe('AnalyticsSection', () => {
  it('период — тихие вкладки, запрос уходит с числом дней; в «Все цифры» периода нет', async () => {
    render(<AnalyticsSection adminKey="k" />);
    expect(screen.getByRole('tab', { name: '30 дней' }).getAttribute('aria-selected')).toBe('true');
    fireEvent.click(screen.getByRole('tab', { name: '7 дней' }));
    await waitFor(() => expect(analyticsApi.overview).toHaveBeenLastCalledWith('k', 7));
    fireEvent.click(screen.getByRole('tab', { name: 'Все цифры' }));
    expect(screen.queryByRole('tablist', { name: 'Период' })).toBeNull();
  });
});
