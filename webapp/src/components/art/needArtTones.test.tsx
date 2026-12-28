// @vitest-environment jsdom
// Значок потребности красится её цветом, в «Справочнике» — фиолетовым с коралловым.
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
import { readFileSync } from 'fs';
import { join } from 'path';
import { NEED_ORDER } from '../../../../shared/src/needs/types';
import { NeedArt } from './NeedArt';

describe('NeedArt', () => {
  it('основная форма — --need-N по NEED_ORDER, вторая — его светлый тон, чужих токенов нет', () => {
    NEED_ORDER.forEach((id, i) => {
      const { container } = render(<NeedArt id={id} />);
      expect(container.innerHTML).toContain(`var(--need-${i + 1})`);
      expect(container.innerHTML).toContain(`color-mix(in oklch, var(--need-${i + 1}) 45%, white)`);
      expect(container.innerHTML).not.toContain('--c-');
    });
  });

  it('«Справочник» терапевта: --need-N на значках переназначены, четвёртая — коралловая', () => {
    const css = readFileSync(join(__dirname, '../../styles/paper.css'), 'utf8');
    expect(css).toMatch(/:is\(\.gr-page, \.gd-page, \.gr-ref\) \.pp-art\[data-art="need"\] \{[^}]*--need-1: var\(--c-moss\)[^}]*--need-4: var\(--c-clay\)/);
    expect(css).toContain('.pp-art[data-art="need"] [fill^="color-mix"] { fill: var(--accent-hot); }'); // бледная форма — сиреневая
  });
});
