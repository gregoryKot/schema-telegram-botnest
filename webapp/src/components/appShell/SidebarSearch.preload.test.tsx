// @vitest-environment jsdom
// Палитра ⌘K — отдельный кусок сборки. Боковое меню грузит его заранее, и тогда поле
// ввода стоит с первого кадра: пустой fallback терял первые буквы после ⌘K.
import { Suspense } from 'react';
import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';

vi.mock('../CommandPalette', () => ({ CommandPalette: () => <input aria-label="поиск" /> }));

import { SidebarSearch } from './SidebarSearch';
import { PaletteChunk } from './paletteChunk';

describe('палитра после бокового меню', () => {
  it('открывается сразу с полем ввода, без пустого кадра', async () => {
    render(<SidebarSearch onSearch={() => {}} />);
    await vi.dynamicImportSettled();
    render(
      <Suspense fallback={<span>жду</span>}>
        <PaletteChunk onNavigate={() => {}} onClose={() => {}} />
      </Suspense>,
    );
    expect(screen.getByLabelText('поиск')).toBeTruthy();
  });
});
