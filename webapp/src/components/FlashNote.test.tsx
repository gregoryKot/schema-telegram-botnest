// @vitest-environment jsdom
import { describe, expect, it, afterEach } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { FlashNote } from './FlashNote';

afterEach(cleanup);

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
});
