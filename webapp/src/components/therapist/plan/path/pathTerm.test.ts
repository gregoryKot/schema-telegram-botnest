import { describe, expect, it } from 'vitest';
import { buildPathTemplates } from '../../../../../../shared/src/therapy/path/templates';
import { parseOptionalWeeks } from './pathTerm';
import { templateSize } from './templateSize';

describe('фаза без срока', () => {

  it('parseOptionalWeeks: пусто — без срока, мусор — закрыто', () => {
    expect(['', ' ', '6', '0', 'x'].map(parseOptionalWeeks)).toEqual([
      { valid: true, weeks: null }, { valid: true, weeks: null }, { valid: true, weeks: 6 },
      { valid: false, weeks: null }, { valid: false, weeks: null },
    ]);
  });
});

it('templateSize: у общего шаблона недель целиком нет', () => {
  const [general, , bpd] = buildPathTemplates((ty) => ty);
  expect(templateSize(general)).toBe('5 фаз');
  expect(templateSize(bpd)).toBe(`${bpd.phases.length} фаз · 104 нед.`);
});
