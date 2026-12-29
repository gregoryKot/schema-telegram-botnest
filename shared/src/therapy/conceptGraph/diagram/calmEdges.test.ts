import { describe, it, expect } from 'vitest';
import { calmEdges } from './calmEdges';
import { edgeOpacity } from './diagramFocus';
import type { DiagramEdge } from './diagramTypes';

const link = (i: number): DiagramEdge => ({
  id: `l${i}`,
  from: `m${i}`,
  to: 's',
  kind: 'link',
  points: [],
  color: '',
  opacity: 0.75,
  both: true,
});
const many = Array.from({ length: 13 }, (_, i) => link(i));

describe('calmEdges', () => {
  it('много связей — тише; выбранная фигура возвращает свои в полную силу', () => {
    expect(calmEdges(many)[0].opacity).toBeCloseTo(0.3);
    expect(edgeOpacity(calmEdges(many)[0], 'm0')).toBe(1);
  });

  it('связей немного — как раньше', () => {
    expect(calmEdges(many.slice(0, 12))[0].opacity).toBe(0.75);
  });
});
