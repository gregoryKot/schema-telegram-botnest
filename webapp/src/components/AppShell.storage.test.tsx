// @vitest-environment jsdom
// Приватный режим и забитая квота: любое обращение к хранилищу бросает, а экран
// после входа обязан рендериться.
import { afterEach, describe, expect, it, vi } from 'vitest';
import { cleanup, screen, waitFor } from '@testing-library/react';
import { renderAppShell } from './AppShell.test-helpers';

afterEach(() => { cleanup(); vi.restoreAllMocks(); });

describe('AppShell — хранилище бросает', () => {
  it('setItem, getItem и removeItem отказывают — «Сегодня» на экране', async () => {
    global.ResizeObserver = class { observe() {} unobserve() {} disconnect() {} };
    const refuse = () => { throw new DOMException('quota', 'QuotaExceededError'); };
    for (const method of ['getItem', 'setItem', 'removeItem'] as const) {
      vi.spyOn(Storage.prototype, method).mockImplementation(refuse);
    }
    renderAppShell('/today');
    await waitFor(() => expect(screen.getByTestId('today-section')).toBeTruthy());
    expect(Storage.prototype.setItem).toHaveBeenCalled();
  });
});
