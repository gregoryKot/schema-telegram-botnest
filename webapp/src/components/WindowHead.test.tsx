// @vitest-environment jsdom
import { afterEach, describe, expect, it } from 'vitest';
import { cleanup, render, screen } from '@testing-library/react';
import { WindowHead } from './WindowHead';

afterEach(cleanup);

describe('WindowHead', () => {
  it('заголовок окна — h2, знак скрыт от чтения', () => {
    const { container } = render(<WindowHead sign="limits" title="О советах" label="Автономия" />);
    expect(screen.getByRole('heading', { level: 2, name: 'О\u00a0советах' })).toBeTruthy();
    expect(container.querySelector('[aria-hidden="true"] svg')).not.toBeNull();
  });

  it('своя картинка встаёт вместо знака; заголовок-фаза объявляется, обычный — нет', () => {
    const { container, rerender } = render(<WindowHead sign="limits" art={<i data-own="" />} title="Вдох" live />);
    expect(container.querySelector('[data-own]')).not.toBeNull();
    expect(container.querySelector('svg')).toBeNull();
    expect(screen.getByRole('heading').getAttribute('aria-live')).toBe('polite');
    rerender(<WindowHead sign="limits" title="Вдох" />);
    expect(screen.getByRole('heading').hasAttribute('aria-live')).toBe(false);
  });
});
