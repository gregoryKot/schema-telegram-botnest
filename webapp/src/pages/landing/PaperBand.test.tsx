// @vitest-environment jsdom
// Полоса лендинга (PaperBand): id секции и оттенок сцен в --h.
import { describe, it, expect, afterEach } from 'vitest';
import { render, cleanup } from '@testing-library/react';
import { PaperBand } from './PaperBand';
import { BAND_HUE } from './productContent';

afterEach(() => cleanup());

describe('PaperBand', () => {
  it('секция с id и оттенком этой секции (BAND_HUE), без краёв-срезов', () => {
    const { container } = render(<PaperBand id="how"><p>текст</p></PaperBand>);
    const band = container.querySelector('section#how.pl2-band') as HTMLElement;
    expect(band.style.getPropertyValue('--h')).toBe(String(BAND_HUE.how));
    expect(band.querySelector('svg')).toBeNull();
    expect(band.textContent).toBe('текст');
    expect(band.classList.contains('pl2-band--calm')).toBe(false);
  });

  it('calm — отдельный класс полосы', () => {
    const { container } = render(<PaperBand id="app" calm>x</PaperBand>);
    expect(container.querySelector('section#app')?.classList.contains('pl2-band--calm')).toBe(true);
  });
});
