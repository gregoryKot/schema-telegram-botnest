import { describe, it, expect } from 'vitest';
import { legacyWithText } from './conceptSections';

describe('legacyWithText', () => {
  it('пусто, пробелы и null не считаются', () => {
    expect(legacyWithText({})).toEqual([]);
    expect(legacyWithText({ triggers: '  \n', copingStyles: null })).toEqual([]);
  });
  it('возвращает только прежние поля с текстом, в порядке блока; живые поля не в счёт', () => {
    expect(legacyWithText({ goals: 'a', currentProblems: 'b', copingStyles: 'x', earlyExperience: ' y ' })).toEqual(['earlyExperience', 'copingStyles']);
  });
});
