// @vitest-environment jsdom
// Установка из Telegram: у кого нет VK ID, Яндекс ID и MAX, кнопка ведёт на шаг «добавь вход»,
// у остальных путь прежний. Приглашение и установка вдвоём не стоят.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

vi.mock('../auth/authContext', () => ({ useAuth: () => ({ accessToken: 'tok', isLoading: false, isAuthenticated: true }) }));
vi.mock('../api', () => ({
  api: { trackEvent: vi.fn(), trackPublicEvent: vi.fn(), getSettings: vi.fn().mockResolvedValue({ addressForm: 'ty' }) },
  reportClientError: vi.fn(),
}));
vi.mock('../apiClient', async (orig) => ({ ...(await orig<object>()), authedFetch: vi.fn() }));

import { api } from '../api';
import { isSiteLoginSnoozed } from '../../../shared/src/account/siteLoginOffer';
import { peekReturnTo } from '../auth/returnTo';
import { installTelegram, removeTelegram } from '../host/tgStub.test-helpers';
import { InstallPage } from '../pages/InstallPage';
import { HomeScreenOfferCard } from './HomeScreenOfferCard';
import { HomeScreenSection } from './settingsSheet/HomeScreenSection';

const INSTALL = 'Установить приложение';
const fetchMock = vi.fn();
const openLink = vi.fn();
const me = (...ids: string[]) =>
  fetchMock.mockImplementation((url: string) => Promise.resolve(new Response(JSON.stringify(
    url.includes('link-token') ? {} : { providers: ids.map((provider) => ({ provider, email: null, displayName: null })) },
  ))));
const show = (el: React.ReactNode, at = '/more') =>
  render(
    <MemoryRouter initialEntries={[at]}>
      <Routes>
        <Route path="/more" element={el} />
        <Route path="/install" element={<InstallPage />} />
      </Routes>
    </MemoryRouter>,
  );
const button = (name: string) => screen.findByRole('button', { name });
const ready = (name: string) => waitFor(() => {
  const b = screen.getByRole('button', { name }) as HTMLButtonElement;
  expect(b.disabled).toBe(false);
  return b;
});

beforeEach(() => {
  localStorage.clear();
  sessionStorage.clear();
  vi.stubGlobal('fetch', fetchMock);
  installTelegram({ platform: 'android', openLink });
});
afterEach(() => {
  cleanup();
  removeTelegram();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
});

describe('установка приложения внутри Telegram', () => {
  it.each([['карточка «Ещё»', <HomeScreenOfferCard key="c" />], ['настройки', <HomeScreenSection key="s" mode="messenger" />]])(
    'только Telegram, %s: сначала шаг «добавь вход», браузер не открывается', async (_n, el) => {
      me('telegram');
      show(el);
      expect((screen.getByRole('button', { name: INSTALL }) as HTMLButtonElement).disabled).toBe(true); // ответа ещё нет
      fireEvent.click(await ready(INSTALL));
      await screen.findByText('Сначала добавь вход');
      expect(openLink).not.toHaveBeenCalled();
      await waitFor(() => expect(api.trackEvent).toHaveBeenCalledWith('login_method_offer', { action: 'install_shown' }));
    },
  );

  it.each(['vk', 'yandex', 'max'])('способ %s уже есть: кнопка открывает браузер', async (id) => {
    me('telegram', id);
    show(<HomeScreenOfferCard />);
    fireEvent.click(await ready(INSTALL));
    expect(openLink).toHaveBeenCalledTimes(1);
  });

  it('способы входа не загрузились: путь прежний, состояние не выдумано', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    show(<HomeScreenOfferCard />);
    fireEvent.click(await ready(INSTALL));
    expect(openLink).toHaveBeenCalledTimes(1);
  });

  it('шаг привязывает вход и возвращает на /install, а с готовым входом показывает установку', async () => {
    me('telegram');
    const first = show(null, '/install');
    fireEvent.click(await button('Добавить VK ID'));
    await waitFor(() => expect(peekReturnTo()).toBe('/install'));
    expect(fetchMock.mock.calls.some(([url]) => String(url).includes('/api/auth/link-token'))).toBe(true);
    expect(api.trackEvent).toHaveBeenCalledWith('login_method_offer', { action: 'install_open' });
    first.unmount();

    me('telegram', 'vk');
    show(null, '/install');
    await screen.findByText(/В приложении войди через VK ID/);
    expect(screen.queryByText('Сначала добавь вход')).toBeNull();
  });

  it('предложение одно: пока видна установка, приглашения нет; «Позже» откладывает оба', async () => {
    me('telegram');
    const first = show(<HomeScreenOfferCard />);
    await screen.findByText(/Сначала добавь VK ID или Яндекс ID/);
    expect(screen.queryByText('Добавь вход для сайта')).toBeNull();
    fireEvent.click(screen.getByRole('button', { name: 'Позже' }));
    expect(isSiteLoginSnoozed()).toBe(true);
    expect(screen.queryByText('Добавь вход для сайта')).toBeNull();
    first.unmount();

    localStorage.removeItem('site_login_offer'); // установка отложена, а приглашение снова уместно
    show(<HomeScreenOfferCard />);
    await screen.findByText('Добавь вход для сайта');
    expect(screen.queryByText(INSTALL)).toBeNull();
  });
});
