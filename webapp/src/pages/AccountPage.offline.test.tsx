// @vitest-environment jsdom
// /account стоит вне AppShell: плашку «нет сети» страница показывает сама.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { render, screen, cleanup, act } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { AccountPage } from './AccountPage';
import { AuthContext } from '../auth/authContext';

vi.mock('./account/useAccountData', () => ({
  useAccountData: () => ({ userId: null, providers: [], totp: null, loading: true, error: '', setError: vi.fn(), refresh: vi.fn() }),
}));
vi.mock('./account/TherapistRoleGroup', () => ({ TherapistRoleGroup: () => null }));

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('AccountPage — нет сети', () => {
  it('показывает общую плашку и убирает её, когда сеть вернулась', () => {
    const online = vi.spyOn(navigator, 'onLine', 'get').mockReturnValue(false);
    render(
      <AuthContext.Provider value={{ accessToken: null, logout: vi.fn() } as never}>
        <MemoryRouter><AccountPage /></MemoryRouter>
      </AuthContext.Provider>,
    );
    expect(screen.getByRole('status').textContent).toContain('Нет сети');
    online.mockReturnValue(true);
    act(() => { window.dispatchEvent(new Event('online')); });
    expect(screen.queryByText(/Нет сети/)).toBeNull();
  });
});
