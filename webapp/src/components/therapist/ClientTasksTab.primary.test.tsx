// @vitest-environment jsdom
// Одно главное действие на экран: шапка карточки (ClientQuickActions, любая ширина) заливает только «+ Заметка»,
// «+ Задание» вторичная; вкладка «Задания» своей кнопки назначения не несёт.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { ClientTasksTab } from './ClientTasksTab';
import { ClientQuickActions } from './ClientQuickActions';
import { makeClient, makeClientDetail } from './clientDetail.test-helpers';

vi.mock('../../api', () => ({ api: { getTherapyPlan: () => Promise.resolve([]), getGuideMarks: () => Promise.resolve({ marks: [] }) } }));
const phone = vi.hoisted(() => ({ value: false }));
vi.mock('../useIsMobile', () => ({ useIsMobile: () => phone.value }));

afterEach(cleanup);

describe('Задания клиента — одна залитая кнопка', () => {
  const task = { id: 1, userId: '7', assignedBy: '2', type: 'custom', text: 'Прогулка', targetDays: null, needId: null, dueDate: '2099-01-10', done: null, completedAt: null, createdAt: '2026-11-01T09:00:00.000Z' };
  const renderScreen = (clientTasks: unknown[]) => {
    const d = makeClientDetail({ selectedClient: makeClient({ telegramId: 7, urlCode: 'aaaaaaah' }), clientTasks: clientTasks as never });
    render(<MemoryRouter><ClientQuickActions detail={d} /><ClientTasksTab detail={d} onAssign={vi.fn()} /></MemoryRouter>);
  };
  // Свёртка «Назначить из шаблона» — раскрытие списка (aria-expanded), а не кнопка назначения.
  const assignButtons = () => screen.queryAllByRole('button', { name: /Назначить/ }).filter((b) => !b.hasAttribute('aria-expanded'));
  const filled = () => screen.queryAllByRole('button').filter((b) => b.classList.contains('ds-btn') && !b.classList.contains('ds-btn--secondary') && !b.classList.contains('ds-btn--icon'));

  it.each([true, false])('пустые задания (телефон: %s) — залита только «+ Заметка» шапки', (isPhone) => {
    phone.value = isPhone;
    renderScreen([]);
    expect(filled().map((b) => b.textContent)).toEqual(['+ Заметка']);
    expect(assignButtons()).toHaveLength(0);
  });

  it('телефон, есть задания — вкладка своей кнопки назначения не несёт', () => {
    phone.value = true;
    renderScreen([task]);
    expect(assignButtons()).toHaveLength(0);
    expect(filled().map((b) => b.textContent)).toEqual(['+ Заметка']);
  });
});
