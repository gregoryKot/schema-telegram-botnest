import { describe, expect, it } from 'vitest';
import { phaseItemsLabel } from './phaseItemsLabel';

describe('phaseItemsLabel', () => {
  it('склоняет «пункт»', () => {
    expect([1, 2, 5, 11, 21].map(phaseItemsLabel)).toEqual(['1 пункт', '2 пункта', '5 пунктов', '11 пунктов', '21 пункт']);
  });
});
