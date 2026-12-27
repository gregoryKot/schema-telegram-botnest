// @vitest-environment jsdom
// Одно главное действие на вкладке «Задания»: в пустой — крупная «Выдать задание», в полной — тихая «+ Задание».
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, fireEvent } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClientTasksTab } from './ClientTasksTab';
import { ASSIGN_TEMPLATES } from './assignTemplates';
import { makeClient, makeClientDetail } from './clientDetail.test-helpers';

vi.mock('../../api', () => ({ api: { getTherapyPlan: () => Promise.resolve([]), getGuideMarks: () => Promise.resolve({ marks: [] }) } }));

afterEach(cleanup);

const task = { id: 1, userId: '7', assignedBy: '2', type: 'custom', text: 'Прогулка', targetDays: null, needId: null, dueDate: '2099-01-10', done: null, completedAt: null, createdAt: '2026-11-01T09:00:00.000Z' };
const renderTab = (clientTasks: unknown[], offline = false) => {
  const onAssign = vi.fn();
  const d = makeClientDetail({ selectedClient: makeClient({ telegramId: 7, urlCode: 'aaaaaaah', offline }), clientTasks: clientTasks as never });
  render(<MemoryRouter><ClientTasksTab detail={d} onAssign={onAssign} /></MemoryRouter>);
  return onAssign;
};
const filled = () => screen.queryAllByRole('button').filter((b) => b.classList.contains('ds-btn') && !b.classList.contains('ds-btn--secondary') && !b.classList.contains('ds-btn--icon'));

describe('Задания клиента', () => {
  it('пусто, клиент с аккаунтом: одна залитая кнопка и готовые шаблоны', () => {
    const onAssign = renderTab([]);
    expect(filled().map((b) => b.textContent)).toEqual(['Выдать задание']);
    fireEvent.click(screen.getByRole('button', { name: 'Выдать задание' }));
    expect(onAssign).toHaveBeenLastCalledWith();
    fireEvent.click(screen.getByRole('button', { name: ASSIGN_TEMPLATES[1].title }));
    expect(onAssign).toHaveBeenLastCalledWith(ASSIGN_TEMPLATES[1].preset);
    expect(screen.queryByRole('region', { name: 'Выдать новое' })).toBeNull();
  });

  it('пусто, клиент без аккаунта: шаблонов нет', () => {
    renderTab([], true);
    expect(filled().map((b) => b.textContent)).toEqual(['Выдать задание']);
    expect(screen.queryByRole('button', { name: ASSIGN_TEMPLATES[0].title })).toBeNull();
  });

  it('есть задания — кнопка «+ Задание» тихая, залитых на вкладке нет', () => {
    const onAssign = renderTab([task]);
    expect(filled()).toEqual([]);
    fireEvent.click(screen.getByRole('button', { name: '+ Задание' }));
    expect(onAssign).toHaveBeenCalledWith();
  });
});
