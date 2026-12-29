// @vitest-environment jsdom
// Задание в адресе карточки (`?task=`, clientObjectParam): строка подсвечена (и раскрыта среди закрытых),
// задания нет — параметр снят.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter, useLocation } from 'react-router-dom';
import type { ReactNode } from 'react';
import { ClientTasksTab } from './ClientTasksTab';
import type { ClientDetail } from './clientSheetTypes';
import { NO_PLAN } from './useClientPlan';
import type { UserTask } from '../../api';

vi.mock('./useTaskPlanItems', () => ({ useTaskPlanItems: () => new Map() }));
vi.mock('./TechniqueJournalBlock', () => ({ TechniqueJournalBlock: () => null }));
afterEach(cleanup);
Element.prototype.scrollIntoView = vi.fn();

function Probe() { const l = useLocation(); return <output data-testid="loc">{l.pathname + l.search}</output>; }
const href = () => screen.getByTestId('loc').textContent;
const at = (url: string) => ({ children }: { children: ReactNode }) => <MemoryRouter initialEntries={[url]}>{children}<Probe /></MemoryRouter>;

const task = (id: number, done: boolean): UserTask => ({
  id, userId: 7, assignedBy: 1, type: 'custom', text: `Задание ${id}`, createdAt: '2026-01-01T00:00:00.000Z',
  dueDate: '2026-01-10', done: done ? true : null, completedAt: done ? `2026-01-0${id % 9 + 1}T00:00:00.000Z` : null,
} as unknown as UserTask);
const tasks = [task(1, false), ...[2, 3, 4, 5, 6].map((id) => task(id, true))];
const detail = { clientTasks: tasks, setClientTasks: vi.fn(), selectedClient: { telegramId: 7, urlCode: 'aaaaaaah' }, setClientTab: vi.fn(), clientPlan: NO_PLAN } as unknown as ClientDetail;
const tab = (url: string) => render(<ClientTasksTab detail={detail} onAssign={vi.fn()} />, { wrapper: at(url) });

describe('?task= на вкладке «Задания»', () => {
  it('задание подсвечено, даже если спрятано среди закрытых', () => {
    const { container } = tab('/cabinet/abcdefgh/tasks?task=6');
    expect(container.querySelector('.tb-task--focus')?.textContent).toContain('Задание 6');
    expect(href()).toBe('/cabinet/abcdefgh/tasks?task=6');
  });
  it('задания нет — без подсветки, параметр снят', () => {
    const { container } = tab('/cabinet/abcdefgh/tasks?task=99');
    expect(container.querySelector('.tb-task--focus')).toBeNull();
    expect(href()).toBe('/cabinet/abcdefgh/tasks');
  });
});
