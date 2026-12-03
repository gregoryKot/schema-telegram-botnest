import { describe, it, expect } from 'vitest';
import { collapseTrackerRuns, trackerRunLabel } from './journeyRuns';
import type { JourneyItem } from './journeyMeta';

const t = (d: number): JourneyItem => ({
  type: 'tracker_day',
  at: `2026-07-${String(d).padStart(2, '0')}`,
});
const g: JourneyItem = { type: 'gratitude', at: '2026-07-10' };

describe('collapseTrackerRuns', () => {
  it('три и больше трекера подряд — одна свёртка, остальное на месте', () => {
    const r = collapseTrackerRuns([g, t(9), t(8), t(7), g]);
    expect(r.map((e) => e.kind)).toEqual(['item', 'run', 'item']);
    const run = r[1];
    expect(run.kind === 'run' && run.items.length).toBe(3);
  });
  it('два трекера подряд и трекеры вразбивку остаются строками', () => {
    expect(
      collapseTrackerRuns([t(9), t(8), g, t(7)]).every(
        (e) => e.kind === 'item',
      ),
    ).toBe(true);
  });
});

describe('trackerRunLabel', () => {
  it('склоняет «отметка»', () => {
    expect(trackerRunLabel(3)).toBe('Трекер: 3 отметки');
    expect(trackerRunLabel(5)).toBe('Трекер: 5 отметок');
    expect(trackerRunLabel(21)).toBe('Трекер: 21 отметка');
    expect(trackerRunLabel(12)).toBe('Трекер: 12 отметок');
  });
});
