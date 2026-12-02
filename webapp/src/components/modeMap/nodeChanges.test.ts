import { describe, it, expect } from 'vitest';
import { NodeChangeset, type NodeChange } from '@xyflow/react';
import { classifyNodeChanges } from './nodeChanges';

// v13: onNodesChange получает NodeChangeset; в разбор уходит его toArray().
const parse = (changes: NodeChange[]) => classifyNodeChanges(new NodeChangeset(changes).toArray());

describe('classifyNodeChanges', () => {
  it('начало перетаскивания', () => {
    expect(parse([{ id: 'a', type: 'position', dragging: true, position: { x: 1, y: 2 } }]))
      .toEqual({ startMove: true, endMove: false, resizedIds: [] });
  });
  it('конец перетаскивания', () => {
    expect(parse([{ id: 'a', type: 'position', dragging: false }]))
      .toEqual({ startMove: false, endMove: true, resizedIds: [] });
  });
  it('ресайз: id попадает в список, конец ресайза — endMove', () => {
    expect(parse([{ id: 'b', type: 'dimensions', resizing: true, dimensions: { width: 5, height: 5 } }]).resizedIds).toEqual(['b']);
    expect(parse([{ id: 'b', type: 'dimensions', resizing: false }]).endMove).toBe(true);
  });
  it('выделение и измерение без resizing — не движение', () => {
    expect(parse([{ id: 'a', type: 'select', selected: true }, { id: 'a', type: 'dimensions', dimensions: { width: 1, height: 1 } }]))
      .toEqual({ startMove: false, endMove: false, resizedIds: [] });
  });
});
