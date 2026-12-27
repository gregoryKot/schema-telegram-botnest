// @vitest-environment jsdom
// Значок потребности красится её цветом; тот же мотив как знак темы — палитрой бумаги.
import { describe, it, expect } from 'vitest';
import { render } from '@testing-library/react';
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

  it('plain — палитра бумаги', () => {
    const { container } = render(<NeedArt id="attachment" plain />);
    expect(container.innerHTML).not.toContain('--need-');
  });
});
