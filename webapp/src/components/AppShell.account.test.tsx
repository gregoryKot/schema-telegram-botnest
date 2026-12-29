// @vitest-environment jsdom
// «Вход и защита» внутри оболочки: меню остаётся, нижней панели нет, сбой и загрузка раздела страницу не закрывают.
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';
import { cleanup, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';
import './AppShell.test-helpers';
import { AppShell } from './AppShell';
import { ScreenShareHidden } from './appShell/ScreenShareHidden';
import { setScreenShare } from './appShell/screenShareMode';
import { api } from '../api';

const mockApi = api as unknown as Record<string, ReturnType<typeof vi.fn>>;
const show = (path = '/account') => render(
  <MemoryRouter initialEntries={[path]}>
    <Routes>
      <Route element={<AppShell />}>
        <Route path="/account" element={<ScreenShareHidden stub><h1>Вход и защита</h1></ScreenShareHidden>} />
        <Route path="*" element={null} />
      </Route>
    </Routes>
  </MemoryRouter>,
);

beforeEach(() => {
  global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
  localStorage.clear();
  sessionStorage.clear();
  vi.clearAllMocks();
});
afterEach(() => { setScreenShare(false); cleanup(); });

describe('AppShell — /account', () => {
  it('страница вместо раздела, боковое меню есть, нижней панели нет', async () => {
    const { container } = show();
    expect(await screen.findByRole('heading', { name: 'Вход и защита' })).toBeTruthy();
    await waitFor(() => expect(container.querySelector('.sidebar')).not.toBeNull());
    expect(container.querySelector('.mobile-nav')).toBeNull();
    expect(screen.queryByTestId('today-section')).toBeNull();
    expect(container.querySelectorAll('.page')).toHaveLength(1);
  });

  it('контрольный образец: на разделе нижняя панель есть, страницы аккаунта нет', async () => {
    const { container } = show('/today');
    await screen.findByTestId('today-section');
    expect(container.querySelector('.mobile-nav')).not.toBeNull();
    expect(screen.queryByText('Вход и защита')).toBeNull();
  });

  it('данные раздела не пришли — аккаунт всё равно открыт', async () => {
    for (const f of Object.values(mockApi)) if (vi.isMockFunction(f)) f.mockRejectedValueOnce(new Error('500'));
    show();
    expect(screen.getByRole('heading', { name: 'Вход и защита' })).toBeTruthy();
    await new Promise((r) => setTimeout(r, 30));
    expect(screen.getByRole('heading', { name: 'Вход и защита' })).toBeTruthy();
  });

  it('последним разделом клиента аккаунт не запоминается', async () => {
    localStorage.setItem('last_client_path', '/diary');
    show();
    await screen.findByRole('heading', { name: 'Вход и защита' });
    expect(localStorage.getItem('last_client_path')).toBe('/diary');
  });

  it('«Показ экрана» — вместо страницы заглушка, одна', () => {
    setScreenShare(true);
    const { container } = show();
    expect(screen.queryByText('Вход и защита')).toBeNull();
    expect(container.querySelectorAll('.page')).toHaveLength(1);
  });
});
