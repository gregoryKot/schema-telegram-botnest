import { describe, expect, it } from 'vitest';
import { noteLine } from './noteLine';

const work = [{ id: '1', kind: 'custom' as const, customName: 'Песочница', modeIds: [], schemaIds: [], needIds: [], fields: {} }];

describe('noteLine', () => {
  it('запись без текста называется тем, что делали; с текстом — первой фразой', () => {
    expect(noteLine({ text: '', work })).toBe('Песочница');
    expect(noteLine({ text: 'Знакомство.', work })).toContain('Знакомство');
    expect(noteLine({ text: '' })).toBe('');
  });
});
