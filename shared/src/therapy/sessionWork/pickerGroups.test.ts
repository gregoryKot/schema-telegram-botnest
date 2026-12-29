import { describe, it, expect } from 'vitest';
import { isWorkGroupExpanded } from './pickerGroups';

const many = {
  title: 'Техники',
  options: [
    { kind: 'technique' as const, refId: 'a', name: 'А' },
    { kind: 'technique' as const, refId: 'b', name: 'Б' },
  ],
};
const one = {
  title: 'Своё',
  options: [{ kind: 'custom' as const, name: 'Своё' }],
};

describe('isWorkGroupExpanded', () => {
  it('свёрнута без поиска; раскрыта открытая и при поиске; из одного пункта — как все', () => {
    expect(isWorkGroupExpanded(many, null, false)).toBe(false);
    expect(isWorkGroupExpanded(many, 'Техники', false)).toBe(true);
    expect(isWorkGroupExpanded(many, 'Своё', true)).toBe(true);
    expect(isWorkGroupExpanded(one, null, false)).toBe(false);
  });
});
