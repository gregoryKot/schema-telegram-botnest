// @vitest-environment jsdom
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup, waitFor } from '@testing-library/react';
import { ScheduleSlotStepPicker } from './ScheduleSlotStepPicker';

vi.mock('../../api', () => ({
  api: { adminGetSlotStep: vi.fn(), adminSetSlotStep: vi.fn() },
}));
import { api } from '../../api';
const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;

beforeEach(() => {
  vi.clearAllMocks();
  mockApi.adminGetSlotStep.mockResolvedValue({ stepMin: 60 });
  mockApi.adminSetSlotStep.mockResolvedValue({ stepMin: 30 });
});
afterEach(cleanup);

describe('ScheduleSlotStepPicker', () => {
  it('показывает шаг с сервера и сохраняет новый', async () => {
    const onSaved = vi.fn();
    render(<ScheduleSlotStepPicker adminKey="k" onSaved={onSaved} />);
    const select = await screen.findByRole('combobox');
    await waitFor(() => expect((select as HTMLSelectElement).value).toBe('60'));

    fireEvent.change(select, { target: { value: '30' } });
    await waitFor(() => expect(onSaved).toHaveBeenCalled());
    expect(mockApi.adminSetSlotStep).toHaveBeenCalledWith('k', 30);
  });

  it('тот же шаг не отправляется повторно', async () => {
    const onSaved = vi.fn();
    render(<ScheduleSlotStepPicker adminKey="k" onSaved={onSaved} />);
    const select = await screen.findByRole('combobox');
    await waitFor(() => expect((select as HTMLSelectElement).value).toBe('60'));
    fireEvent.change(select, { target: { value: '60' } });
    expect(mockApi.adminSetSlotStep).not.toHaveBeenCalled();
  });

  it('ошибка сохранения видна, onSaved не зовётся', async () => {
    mockApi.adminSetSlotStep.mockRejectedValue(new Error('нет связи'));
    const onSaved = vi.fn();
    render(<ScheduleSlotStepPicker adminKey="k" onSaved={onSaved} />);
    const select = await screen.findByRole('combobox');
    await waitFor(() => expect((select as HTMLSelectElement).value).toBe('60'));
    fireEvent.change(select, { target: { value: '15' } });
    expect((await screen.findByRole('alert')).textContent).toContain('нет связи');
    expect(onSaved).not.toHaveBeenCalled();
  });
});
