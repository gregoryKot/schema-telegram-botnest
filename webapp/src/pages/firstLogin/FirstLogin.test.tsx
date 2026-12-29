// @vitest-environment jsdom
// Вопрос до создания аккаунта: фронт шлёт только ответ, «есть в Telegram» и устаревший вопрос входа не дают.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router-dom';

const setAccessToken = vi.fn();
vi.mock('../../auth/authContext', () => ({ useAuth: () => ({ setAccessToken, isAuthenticated: false }) }));
vi.mock('../../api', () => ({ reportClientError: vi.fn() }));

import { rememberLoginConsent, takeLoginConsent } from '../../auth/loginConsent';
import { botSigninUrl } from '../../utils/botConfig';
import { FirstLoginGate, FirstLoginPage } from './FirstLoginPage';

const fetchMock = vi.fn();
const reply = (status: number, body: unknown = {}) =>
  fetchMock.mockResolvedValue(new Response(JSON.stringify(body), { status }));
const open = (search = '?via=vk') =>
  render(
    <MemoryRouter initialEntries={[`/auth/first${search}`]}>
      <Routes>
        <Route path="/auth/first" element={<FirstLoginPage />} />
        <Route path="/auth/callback" element={<div>вошли</div>} />
        <Route path="/auth/confirm" element={<div>сверка</div>} />
        <Route path="/login" element={<div>экран входа</div>} />
      </Routes>
    </MemoryRouter>,
  );
const sayNew = () => fireEvent.click(screen.getByRole('button', { name: 'Да, создать аккаунт' }));
const sayTelegram = () => fireEvent.click(screen.getByRole('button', { name: 'Нет, записи есть в Telegram' }));

beforeEach(() => {
  vi.stubGlobal('fetch', fetchMock);
  rememberLoginConsent('v1');
});
afterEach(() => {
  cleanup();
  vi.clearAllMocks();
  vi.unstubAllGlobals();
  localStorage.clear();
});

describe('FirstLogin', () => {
  it('до ответа ничего не отправляет и называет способ входа', () => {
    open();
    expect(screen.getByText(/Через VK ID сюда ещё не входили/)).toBeTruthy();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('«создать аккаунт»: уходит только ответ, сессия поднята, согласие остаётся кабинету', async () => {
    reply(200, { next: '/auth/callback', accessToken: 'tok', expiresIn: 900 });
    open();
    sayNew();
    await screen.findByText('вошли');
    expect(JSON.parse(fetchMock.mock.calls[0][1].body as string)).toEqual({ answer: 'new' });
    expect(setAccessToken).toHaveBeenCalledWith('tok', 900);
    expect(takeLoginConsent()).toBe('v1');
  });

  it('вход для приложения: ведёт на сверку кода', async () => {
    reply(200, { next: '/auth/confirm?code=ABCD2345', accessToken: 'tok', expiresIn: 900 });
    open();
    sayNew();
    await screen.findByText('сверка');
  });

  it('«есть в Telegram»: входа нет, согласие стёрто, кнопка ведёт в бота на «Добавить вход»', async () => {
    reply(200, { next: null });
    open('?via=yandex');
    sayTelegram();
    await screen.findByText('Добавь Яндекс ID в Telegram');
    expect(setAccessToken).not.toHaveBeenCalled();
    expect(takeLoginConsent()).toBeNull();
    expect(screen.getByRole('link', { name: 'Открыть бота' }).getAttribute('href')).toBe(botSigninUrl);
    expect(screen.getByRole('link', { name: 'Вернуться ко входу' }).getAttribute('href')).toBe('/login');
  });

  it('вопрос устарел (410): аккаунта нет, зовёт войти ещё раз', async () => {
    reply(410);
    open();
    sayNew();
    await screen.findByText('Вход не завершён');
    expect(setAccessToken).not.toHaveBeenCalled();
  });

  it('сбой сети: ошибка на экране, обе кнопки снова живые', async () => {
    fetchMock.mockRejectedValue(new TypeError('Failed to fetch'));
    open();
    sayNew();
    await screen.findByRole('alert');
    expect((screen.getByRole('button', { name: 'Да, создать аккаунт' }) as HTMLButtonElement).disabled).toBe(false);
  });

  it('чужое значение via — на экран входа', () => {
    open('?via=google');
    expect(screen.getByText('экран входа')).toBeTruthy();
  });

  it('MAX: с токеном экран никуда не уводит, предлагает VK ID или Яндекс ID', async () => {
    reply(200, { next: '/auth/callback', accessToken: 'tok', expiresIn: 900 });
    const max = () => render(<MemoryRouter><FirstLoginGate via="max" /></MemoryRouter>);
    const { unmount } = max();
    sayNew();
    await waitFor(() => expect(setAccessToken).toHaveBeenCalledWith('tok', 900));
    expect(screen.getByText('Первый раз здесь?')).toBeTruthy();
    unmount();
    reply(200, { next: null });
    max();
    sayTelegram();
    await screen.findByText('Добавь VK ID или Яндекс ID в Telegram');
  });
});
