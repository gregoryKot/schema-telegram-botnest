// @vitest-environment jsdom
// Карта из адреса, которой нет в списке: показываем список и снимаем её из адреса.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, render, waitFor } from '@testing-library/react';
import { ModeMapPhoneList } from './ModeMapPhoneList';

const listModeMaps = vi.fn();
vi.mock('../../api', () => ({
  api: { listModeMaps: (...a: unknown[]) => listModeMaps(...a), getModeMap: () => new Promise(() => {}) },
  reportClientError: vi.fn(),
}));
afterEach(cleanup);

describe('ModeMapPhoneList', () => {
  it('карты из адреса нет — onPick(null) один раз, на экране список', async () => {
    listModeMaps.mockResolvedValue([]);
    const onPick = vi.fn();
    const { findByText } = render(<ModeMapPhoneList clientId={1} initialMapId={7} onPick={onPick} onOpenConcept={vi.fn()} />);
    expect(await findByText(/Карты рисуют на компьютере/)).toBeTruthy();
    await waitFor(() => expect(onPick).toHaveBeenCalledTimes(1));
    expect(onPick).toHaveBeenCalledWith(null);
  });
});
