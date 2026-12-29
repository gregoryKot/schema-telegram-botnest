// @vitest-environment jsdom
// «Значок на экране» в настройках сайта: в мессенджере — та же кнопка, что у
// карточки на «Сегодня» (shared AddHomeScreenButton), в браузере — установка PWA.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { MemoryRouter } from 'react-router-dom';
import { render, screen, fireEvent, cleanup, act } from '@testing-library/react';
import { HomeScreenSection } from './HomeScreenSection';
import { installTelegram, removeTelegram } from '../../host/tgStub.test-helpers';
import { _resetInstallPromptForTests } from '../../utils/pwaInstall';

vi.mock('../../auth/authContext', () => ({ useAuth: () => ({ accessToken: null, isLoading: false }) }));
vi.mock('../../api', () => ({ reportClientError: vi.fn() }));
vi.mock('../../apiClient', () => ({
  authedFetch: vi.fn().mockResolvedValue({
    ok: true,
    status: 200,
    json: () => Promise.resolve({ deviceCode: 'd'.repeat(64), expiresIn: 120 }),
  }),
}));

afterEach(() => {
  cleanup();
  removeTelegram();
  _resetInstallPromptForTests();
  vi.restoreAllMocks();
});

describe('HomeScreenSection — внутри мессенджера', () => {
  it('Android: кнопка открывает /install через openLink, подсказка про браузер', () => {
    const openLink = vi.fn();
    installTelegram({ platform: 'android', openLink });
    render(<HomeScreenSection mode="messenger" />, { wrapper: MemoryRouter });
    fireEvent.click(screen.getByRole('button', { name: 'Установить приложение' }));
    expect(openLink).toHaveBeenCalledTimes(1);
    expect(String(openLink.mock.calls[0][0])).toMatch(/\/install(#h=[0-9a-f]{64})?$/);
    expect(screen.getByText(/Откроется сайт в браузере/)).toBeTruthy();
  });

  it('iOS: настоящая ссылка на /install', () => {
    installTelegram({ platform: 'ios' });
    render(<HomeScreenSection mode="messenger" />, { wrapper: MemoryRouter });
    const a = screen.getByRole('link', { name: 'Установить приложение' });
    expect(a.getAttribute('href')).toMatch(/\/install(#h=[0-9a-f]{64})?$/);
    expect(screen.getByText(/Откроется сайт в Safari/)).toBeTruthy();
  });
});

describe('HomeScreenSection — в браузере', () => {
  it('нет нативного промпта — шаги установки для платформы', () => {
    render(<HomeScreenSection mode="browser" />);
    expect(screen.getByText(/Сайт ставится как приложение/)).toBeTruthy();
    expect(screen.queryByText('Установить приложение')).toBeNull();
    expect(document.querySelectorAll('.st-steps li').length).toBeGreaterThan(0);
  });

  it('есть пойманный beforeinstallprompt — кнопка «Установить приложение» зовёт prompt()', async () => {
    const prompt = vi.fn().mockResolvedValue(undefined);
    const ev = Object.assign(new Event('beforeinstallprompt', { cancelable: true }), {
      prompt,
      userChoice: Promise.resolve({ outcome: 'accepted' as const }),
    });
    window.dispatchEvent(ev);
    render(<HomeScreenSection mode="browser" />);
    const btn = screen.getByRole('button', { name: 'Установить приложение' });
    await act(async () => { fireEvent.click(btn); });
    expect(prompt).toHaveBeenCalledTimes(1);
  });

  it('после appinstalled — «Готово», кнопок и шагов больше нет', () => {
    render(<HomeScreenSection mode="browser" />);
    act(() => { window.dispatchEvent(new Event('appinstalled')); });
    expect(screen.getByText(/Готово: значок появился/)).toBeTruthy();
    expect(document.querySelectorAll('.st-steps').length).toBe(0);
  });
});
