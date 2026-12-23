// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { ScrollLock } from './ScrollLock';

vi.mock('./openSheets', () => ({ useAnySheetOpen: () => true }));
afterEach(() => { cleanup(); vi.restoreAllMocks(); });

const html = document.documentElement;
const widths = (inner: number, client: number) => {
  vi.spyOn(window, 'innerWidth', 'get').mockReturnValue(inner);
  vi.spyOn(html, 'clientWidth', 'get').mockReturnValue(client);
};

describe('ScrollLock: жёлоб полосы прокрутки', () => {
  it('полоса занимает место — жёлоб держится, пока заперто', () => {
    widths(1280, 1270);
    const { unmount } = render(<ScrollLock />);
    expect(html.style.scrollbarGutter).toBe('stable');
    unmount();
    expect(html.style.scrollbarGutter).toBeFalsy();
  });
  it('накладная полоса — жёлоб не добавляется', () => {
    widths(375, 375);
    render(<ScrollLock />);
    expect(html.style.scrollbarGutter).toBeFalsy();
  });
});
