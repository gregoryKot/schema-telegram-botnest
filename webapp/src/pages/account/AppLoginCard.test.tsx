// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import type { AccountProvider } from './ProviderRows';
import { AppLoginCard } from './AppLoginCard';

afterEach(cleanup);
const show = (...ids: AccountProvider['provider'][]) =>
  render(<MemoryRouter><AppLoginCard providers={ids.map((provider) => ({ provider, displayName: null, email: null }))} /></MemoryRouter>);

describe('AppLoginCard', () => {
  it.each(['vk', 'yandex', 'max'] as const)('вход через %s — карточка ведёт на ввод кода', (id) => {
    show('email', id);
    expect(screen.getByRole('link', { name: 'Ввести код' }).getAttribute('href')).toBe('/auth/confirm');
  });

  it('только Telegram и почта — сервер такой вход не одобрит, карточки нет', () => {
    const { container } = show('telegram', 'email');
    expect(container.innerHTML).toBe('');
  });
});
