// @vitest-environment jsdom
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { ClientOverviewLinks } from './ClientOverviewLinks';

const { getPlan, listMaps } = vi.hoisted(() => ({ getPlan: vi.fn(), listMaps: vi.fn() }));
vi.mock('../../api', async (orig) => ({
  ...(await orig<typeof import('../../api')>()),
  api: { getTherapyPlan: getPlan, listModeMaps: listMaps },
}));

afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('ClientOverviewLinks', () => {
  it('план и карты: числа и переходы во вкладки', async () => {
    getPlan.mockResolvedValue([{ id: 1, status: 'active' }, { id: 2, status: 'planned' }]);
    listMaps.mockResolvedValue([{ id: 1 }]);
    const setTab = vi.fn();
    render(<ClientOverviewLinks clientId={-1 as never} setClientTab={setTab} />);
    expect(await screen.findByText('В плане 2 пункта, в работе 1')).toBeTruthy();
    await screen.findByText('1 карта режимов');
    fireEvent.click(screen.getByRole('button', { name: 'Открыть план →' }));
    fireEvent.click(screen.getByRole('button', { name: 'Открыть карты →' }));
    expect(setTab.mock.calls).toEqual([['plan'], ['mode_map']]);
  });

  it('плана и карт нет: приглашение в план, строки карт нет', async () => {
    getPlan.mockResolvedValue([]);
    listMaps.mockResolvedValue([]);
    render(<ClientOverviewLinks clientId={-1 as never} setClientTab={vi.fn()} />);
    await waitFor(() => expect(screen.getByText('Составить план →')).toBeTruthy());
    expect(screen.queryByText('Открыть карты →')).toBeNull();
  });
});
