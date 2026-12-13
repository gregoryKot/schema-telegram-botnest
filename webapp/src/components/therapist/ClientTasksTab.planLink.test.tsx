// @vitest-environment jsdom
// Задание, выданное из пункта плана, несёт метку «из плана: <пункт>» с переходом на вкладку плана; обычное — без метки.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent, waitFor } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClientTasksTab } from './ClientTasksTab';
import { makeClient, makeClientDetail } from './clientDetail.test-helpers';

const getPlan = vi.hoisted(() => vi.fn());
vi.mock('../../api', () => ({ api: { getGuideMarks: () => Promise.resolve({ marks: [] }), getTherapyPlan: getPlan } }));

afterEach(cleanup);

const task = (id: number, text: string) => ({ id, userId: '7', assignedBy: '2', type: 'custom', text, targetDays: null, needId: null, dueDate: '2099-01-10', done: null, completedAt: null, createdAt: '2026-11-01T09:00:00.000Z' });

describe('ClientTasksTab — метка «из плана»', () => {
  it('у выданного из пункта задания метка ведёт на вкладку плана, у другого её нет', async () => {
    getPlan.mockResolvedValue([{ id: 1, text: 'Дневник чувств', taskId: 11 }, { id: 2, text: 'Свой пункт', taskId: null }]);
    const d = makeClientDetail({ selectedClient: makeClient({ telegramId: 7, urlCode: 'aaaaaaah' }), clientTasks: [task(11, 'Вести дневник'), task(12, 'Прогулка')] as never });
    render(<MemoryRouter><ClientTasksTab detail={d} onAssign={vi.fn()} /></MemoryRouter>);
    const link = await waitFor(() => screen.getByRole('button', { name: /из плана: Дневник чувств/ }));
    expect(screen.queryAllByRole('button', { name: /из плана/ })).toHaveLength(1);
    fireEvent.click(link);
    expect(d.setClientTab).toHaveBeenCalledWith('plan');
  });

  it('план не загрузился — задания без метки', async () => {
    getPlan.mockRejectedValue(new Error('x'));
    const d = makeClientDetail({ selectedClient: makeClient({ telegramId: 7, urlCode: 'aaaaaaah' }), clientTasks: [task(11, 'Вести дневник')] as never });
    render(<MemoryRouter><ClientTasksTab detail={d} onAssign={vi.fn()} /></MemoryRouter>);
    await waitFor(() => expect(getPlan).toHaveBeenCalled());
    expect(screen.queryByRole('button', { name: /из плана/ })).toBeNull();
  });
});
