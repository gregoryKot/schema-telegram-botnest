// @vitest-environment jsdom
import { render, screen } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { Dialog } from './Dialog';

afterEach(() => vi.unstubAllGlobals());

describe('Dialog над клавиатурой', () => {
  it('подложка получает высоту видимой области', () => {
    vi.stubGlobal('visualViewport', Object.assign(new EventTarget(), { height: 320, offsetTop: 40, scale: 1 }));
    render(<Dialog label="Окно" onClose={() => {}}>текст</Dialog>);
    const backdrop = screen.getByRole('dialog').parentElement!;
    expect(backdrop.style.getPropertyValue('--vvh')).toBe('320px');
    expect(backdrop.style.getPropertyValue('--vvt')).toBe('40px');
  });
});
