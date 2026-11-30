// @vitest-environment jsdom
// Листы «Пути терапии» на настоящих текстах: пункт с номером в тексте рисуется шагом (номер ставит список),
// и ни один пункт не сворачивается в обрывок вроде «1. ещё».
import { describe, it, expect } from 'vitest';
import { cleanup, render } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import * as guide from '../../../../../shared/src/schemaTherapy/guide';
import { phaseView } from '../../../sections/guide/guideReferencePhases';
import { PhaseGuideSheet } from './PhaseGuideSheet';

const tr = (_ty: string, vy: string) => vy;
const noop = () => {};

describe('лист фазы: пункты списков', () => {
  it('номер пункта ставит список, а видимая часть свёрнутого пункта — фраза, не обрывок', () => {
    const phases = guide.buildPhaseGuides(tr);
    let steps = 0;
    for (const p of phases) {
      const { container } = render(
        <MemoryRouter><PhaseGuideSheet view={phaseView(guide, tr, phases, p.id)!} onOpenMode={noop} onOpenTechnique={noop} onOpenNote={noop} onOpenPhase={noop} onClose={noop} /></MemoryRouter>,
      );
      for (const li of container.querySelectorAll('.gd-points > li, .gd-steps > li')) {
        const shown = [...li.querySelectorAll('.gd-fold-text')].map((el) => {
          const copy = el.cloneNode(true) as HTMLElement;
          copy.querySelectorAll('[hidden], button').forEach((x) => x.remove());
          return copy.textContent?.trim() ?? '';
        }).join(' ');
        expect(shown.length, `${p.id}: «${shown}»`).toBeGreaterThanOrEqual(5);
        expect(shown, p.id).not.toMatch(/^\d+\.\s/);
      }
      steps += container.querySelectorAll('.gd-steps > li').length;
      cleanup();
    }
    expect(steps).toBeGreaterThan(0);
  });
});
