// @vitest-environment jsdom
// Примитив «Показа экрана»: выключен — содержимое как есть; включён — ничего или заглушка, из которой показ выключается.
import { describe, it, expect, vi, afterEach } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { ScreenShareHidden } from './ScreenShareHidden';
import { readScreenShare, setScreenShare } from './screenShareMode';

vi.mock('../../api', () => ({ api: { trackEvent: vi.fn() } }));
afterEach(() => { cleanup(); localStorage.clear(); });

describe('ScreenShareHidden', () => {
  it('выключен — содержимое на месте', () => {
    render(<ScreenShareHidden stub><p>Анна</p></ScreenShareHidden>);
    expect(screen.getByText('Анна')).toBeTruthy();
  });
  it('включён — без заглушки ничего не рисует', () => {
    setScreenShare(true);
    const { container } = render(<ScreenShareHidden><p>Анна</p></ScreenShareHidden>);
    expect(container.textContent).toBe('');
  });
  it('включён — заглушка вместо содержимого, её кнопка выключает показ', () => {
    setScreenShare(true);
    render(<ScreenShareHidden stub><p>Анна</p></ScreenShareHidden>);
    expect(screen.queryByText('Анна')).toBeNull();
    expect(screen.getByText('Скрыто: показ экрана')).toBeTruthy();
    expect(screen.getByText(/сначала открой её, потом включи показ/)).toBeTruthy(); // не тупик: сказано, как показать карточку
    fireEvent.click(screen.getByRole('button', { name: 'Выключить показ экрана' }));
    expect(readScreenShare()).toBe(false);
    expect(screen.getByText('Анна')).toBeTruthy();
  });
});
