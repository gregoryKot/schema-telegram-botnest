// @vitest-environment jsdom
import { describe, expect, it, afterEach, vi } from 'vitest';
import { act, cleanup, render, screen } from '@testing-library/react';
import { FLASH_EXIT_MS, FlashNote } from './FlashNote';

afterEach(() => { cleanup(); vi.useRealTimers(); });

describe('FlashNote', () => {
  it('регион стоит до сообщения, текст вставляется в него же', () => {
    const { rerender } = render(<FlashNote on={false} className="c">Добавлено</FlashNote>);
    const region = document.querySelector('[aria-live="polite"]')!;
    expect(region.textContent).toBe('');
    rerender(<FlashNote on className="c">Добавлено</FlashNote>);
    expect(document.querySelector('[aria-live]')).toBe(region);
    expect(region.textContent).toBe('Добавлено');
  });

  it('ошибка — assertive', () => {
    render(<FlashNote on tone="err" className="c">Не вышло</FlashNote>);
    expect(screen.getByText('Не вышло').getAttribute('aria-live')).toBe('assertive');
  });

  it('уход: текст держится, пока гаснет; повторный показ отменяет уход', () => {
    vi.useFakeTimers();
    const note = (on: boolean) => <FlashNote on={on} className="c">Добавлено</FlashNote>;
    const { rerender } = render(note(true));
    const region = document.querySelector('[aria-live]')!;
    rerender(note(false));
    expect(region.className).toBe('c flash-note is-leaving');
    rerender(note(true));
    act(() => { vi.advanceTimersByTime(FLASH_EXIT_MS); });
    expect(region.className).toBe('c flash-note');
    rerender(note(false));
    act(() => { vi.advanceTimersByTime(FLASH_EXIT_MS); });
    expect(region.className).toBe('ds-vh');
    expect(region.textContent).toBe('');
  });
});
