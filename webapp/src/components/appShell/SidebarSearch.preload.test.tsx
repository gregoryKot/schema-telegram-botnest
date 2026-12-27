// @vitest-environment jsdom
// Палитра ⌘K — отдельный кусок сборки: без загрузки заранее первые буквы
// после сочетания клавиш уходят в никуда.
import { describe, it, expect, vi } from 'vitest';
import { render, waitFor } from '@testing-library/react';

const loaded = vi.fn();
vi.mock('../CommandPalette', () => { loaded(); return { CommandPalette: () => null }; });

import { SidebarSearch } from './SidebarSearch';

describe('SidebarSearch', () => {
  it('грузит палитру сразу, не дожидаясь нажатия', async () => {
    expect(loaded).not.toHaveBeenCalled();
    render(<SidebarSearch onSearch={() => {}} />);
    await waitFor(() => expect(loaded).toHaveBeenCalled());
  });
});
