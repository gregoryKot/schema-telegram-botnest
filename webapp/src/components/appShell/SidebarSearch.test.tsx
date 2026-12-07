// @vitest-environment jsdom
// Поиск «Перейти к…» в кабинете терапевта живёт в боковом меню, а не отдельной полосой над страницей:
// в режиме терапевта верхней строки нет, пункт меню открывает палитру; у клиента — наоборот.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { Sidebar } from './Sidebar';
import { ShellTopbar } from './ShellTopbar';
import { DESKTOP_NAV_ITEMS } from './navItems';
import { setSidebarCollapsed } from './sidebarCollapse';

vi.mock('../../api', () => ({ api: { trackEvent: vi.fn(), getTasks: vi.fn().mockResolvedValue([]) }, reportClientError: vi.fn() }));
vi.mock('../../auth/authContext', () => ({ useAuth: () => ({ logout: vi.fn() }) }));

afterEach(() => { cleanup(); setSidebarCollapsed(false); localStorage.clear(); });

function renderSidebar(therapist: boolean, onSearch = vi.fn()) {
  render(
    <MemoryRouter initialEntries={[therapist ? '/cabinet/today' : '/today']}>
      <Sidebar items={DESKTOP_NAV_ITEMS} therapistMode={therapist} userRole={therapist ? 'THERAPIST' : 'CLIENT'}
               onSwitchMode={vi.fn()} therapistClients={[]} needs={[]} ratings={{}} displayName="Григорий"
               onOpenTracker={vi.fn()} onOpenSettings={vi.fn()} onSearch={onSearch} />
    </MemoryRouter>,
  );
  return onSearch;
}

describe('«Перейти к…» в кабинете терапевта', () => {
  it('терапевт: пункт в меню открывает поиск — и в развёрнутом, и в свёрнутом меню', () => {
    const onSearch = renderSidebar(true);
    fireEvent.click(screen.getByRole('button', { name: /^Перейти к…/ }));
    expect(onSearch).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: 'Свернуть меню' }));
    fireEvent.click(screen.getByRole('button', { name: 'Перейти к…' }));
    expect(onSearch).toHaveBeenCalledTimes(2);
  });

  it('клиент: в меню поиска нет — он в верхней строке', () => {
    renderSidebar(false);
    expect(screen.queryByRole('button', { name: /Перейти к…/ })).toBeNull();
  });

  it('верхняя строка: у терапевта её нет, у клиента — поиск и «Мне плохо»', () => {
    const { container, rerender } = render(<ShellTopbar therapistMode onSearch={vi.fn()} onSos={vi.fn()} />);
    expect(container.firstChild).toBeNull();
    const onSearch = vi.fn();
    rerender(<ShellTopbar therapistMode={false} onSearch={onSearch} onSos={vi.fn()} />);
    fireEvent.click(screen.getByText('Перейти к…'));
    expect(onSearch).toHaveBeenCalled();
    expect(screen.getByText('Мне плохо')).toBeTruthy();
  });
});
