// @vitest-environment jsdom
// RequireAuth — точка, где кабинет получает окно кода 2FA (S12, аудит 2026-11):
// без StepUpProvider сверху ручки привязки и отвязки отдавали бы 403 «нужен
// код» обычной ошибкой, и у человека с 2FA привязка не работала бы вовсе.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { useContext } from 'react';
import { render, screen, cleanup } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../api', () => ({
  api: { getSettings: vi.fn().mockResolvedValue({ addressForm: 'ty' }), updateSettings: vi.fn() },
}));

import { AuthContext, type AuthState } from '../auth/authContext';
import { RequireAuth } from './RequireAuth';
import { StepUpContext } from './stepUp/stepUpContext';
import { showInvite } from '../../../shared/src/host/pendingLaunch';
import { AUTH_RETURN_KEY } from '../auth/returnTo';

const auth = (over: Partial<AuthState> = {}): AuthState => {
  const value: AuthState = {
    accessToken: 'tok', isLoading: false, isAuthenticated: true, authError: null,
    setAccessToken: vi.fn(), getAccessToken: () => value.accessToken,
    logout: vi.fn(), refreshToken: vi.fn().mockResolvedValue(true), ...over,
  };
  return value;
};

function Probe() {
  return <div>{useContext(StepUpContext) ? 'окно кода есть' : 'окна кода нет'}</div>;
}

afterEach(cleanup);

describe('RequireAuth', () => {
  it('MAX с незнакомой личностью: вопрос первого входа вместо кабинета и экрана входа', async () => {
    render(
      <MemoryRouter initialEntries={['/today']}>
        <AuthContext.Provider value={auth({ accessToken: null, isAuthenticated: false, firstLogin: true })}>
          <Routes>
            <Route element={<RequireAuth />}><Route path="/today" element={<Probe />} /></Route>
            <Route path="/login" element={<div>login</div>} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('Первый раз здесь?', {}, { timeout: 5000 })).toBeTruthy();
    expect(screen.queryByText('login')).toBeNull();
  });

  it('страницы кабинета получают окно кода 2FA (StepUpProvider)', async () => {
    render(
      <MemoryRouter initialEntries={['/account']}>
        <AuthContext.Provider value={auth()}>
          <Routes>
            <Route element={<RequireAuth />}>
              <Route path="/account" element={<Probe />} />
            </Route>
            <Route path="/login" element={<div>login</div>} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('окно кода есть')).toBeTruthy();
  });

  // Аудит 2026-11, U3: приглашение терапевта — ссылка на сайт. Без входа
  // RequireAuth уводит на /login, и `?startapp=therapy_…` терялся: после входа
  // клиент попадал на «Сегодня» без подключения.
  it('без входа параметр запуска из адреса ждёт входа, а не теряется на /login', async () => {
    localStorage.clear();
    render(
      <MemoryRouter initialEntries={['/today?startapp=therapy_ABC']}>
        <AuthContext.Provider value={auth({ isAuthenticated: false, accessToken: null })}>
          <Routes>
            <Route element={<RequireAuth />}>
              <Route path="/today" element={<div>сегодня</div>} />
            </Route>
            <Route path="/login" element={<div>login</div>} />
          </Routes>
        </AuthContext.Provider>
      </MemoryRouter>,
    );
    expect(await screen.findByText('login')).toBeTruthy();
    expect(showInvite()).toBe('therapy_ABC');
  });

  // E14 (аудит 2026-11): после входа человек попадал на «Сегодня», а не туда,
  // откуда его увели. Адрес ждёт экран входа; параметр запуска — свой путь.
  const renderGuard = (path: string, over: Partial<AuthState>) => render(
    <MemoryRouter initialEntries={[path]}>
      <AuthContext.Provider value={auth({ isAuthenticated: false, accessToken: null, ...over })}>
        <Routes>
          <Route element={<RequireAuth />}>
            <Route path="/diary" element={<div>записи</div>} />
          </Route>
          <Route path="/login" element={<div>login</div>} />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  );

  it('без входа запоминает адрес с query для возврата, параметр запуска — отдельно', async () => {
    localStorage.clear();
    sessionStorage.clear();
    renderGuard('/diary?tab=schemas&startapp=therapy_ABC', {});
    expect(await screen.findByText('login')).toBeTruthy();
    expect(sessionStorage.getItem(AUTH_RETURN_KEY)).toBe('/diary?tab=schemas');
    expect(showInvite()).toBe('therapy_ABC');
  });

  it('пока сессия поднимается или сеть сбоит, на вход не уводят — и адрес не пишется', () => {
    sessionStorage.clear();
    renderGuard('/diary?tab=schemas', { isLoading: true });
    cleanup();
    renderGuard('/diary?tab=schemas', { authError: 'transient' });
    expect(sessionStorage.getItem(AUTH_RETURN_KEY)).toBeNull();
  });
});

