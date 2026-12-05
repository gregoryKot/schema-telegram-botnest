// @vitest-environment jsdom
import { describe, it, expect, afterEach } from 'vitest';
import { render, screen, cleanup } from '@testing-library/react';
import { ModeMapBanner } from './ModeMapBanner';

afterEach(cleanup);

describe('ModeMapBanner', () => {
  it.each([[2, '2 карты'], [5, '5 карт'], [21, '21 карта']])('число карт %i склоняется', (count, text) => {
    render(<ModeMapBanner count={count} onOpen={() => {}} />);
    expect(screen.getByText(new RegExp(`^${text}\\s`))).toBeTruthy();
  });
});
