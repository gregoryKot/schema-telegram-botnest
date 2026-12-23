// @vitest-environment jsdom
// Сбой загрузки карт — ошибка с повтором, а не «Пока нет графических карт».
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import { ModeMapSelector } from './ModeMapSelector';

const { listModeMaps, reportClientError } = vi.hoisted(() => ({ listModeMaps: vi.fn(), reportClientError: vi.fn() }));
vi.mock('../api', () => ({
  api: { listModeMaps, getModeMap: vi.fn(), getConceptualization: vi.fn().mockResolvedValue(null) },
  reportClientError,
}));
afterEach(() => { cleanup(); vi.clearAllMocks(); });

describe('ModeMapSelector: сбой загрузки', () => {
  it('ошибка с повтором и отчётом, повтор — настоящий пустой список', async () => {
    listModeMaps.mockRejectedValueOnce(new Error('500')).mockResolvedValue([]);
    render(<ModeMapSelector clientId={1} />);
    expect(await screen.findByText('Карты не загрузились.')).toBeTruthy();
    expect(screen.queryByText('Пока нет графических карт')).toBeNull();
    expect(reportClientError).toHaveBeenCalledOnce();
    fireEvent.click(screen.getByRole('button', { name: 'Повторить' }));
    expect(await screen.findByText('Пока нет графических карт')).toBeTruthy();
    expect(screen.queryByText('Карты не загрузились.')).toBeNull();
  });
});
