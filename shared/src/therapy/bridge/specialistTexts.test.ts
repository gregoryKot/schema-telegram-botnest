import { describe, it, expect } from 'vitest';
import { buildSpecialistTexts } from './specialistTexts';

const ty = buildSpecialistTexts((a) => a);
const vy = buildSpecialistTexts((_a, b) => b);
const all = (t: typeof ty) =>
  [
    t.sheetTitle,
    t.sheetLead,
    t.free,
    ...t.points.flatMap((p) => [p.title, p.text]),
  ].join(' ');

describe('buildSpecialistTexts', () => {
  it('«вы»-форма не содержит «ты»-обращений, и наоборот', () => {
    expect(all(vy)).not.toMatch(/(^|[^а-яё])(ты|тебя|тебе|твои)([^а-яё]|$)/i);
    expect(all(ty)).not.toMatch(/(^|[^а-яё])(вы|вас|вам|ваши)([^а-яё]|$)/i);
  });

  it('про деньги сказано прямо: сейчас бесплатно, о подписке предупредим', () => {
    expect(ty.free).toMatch(/бесплатн/);
    expect(ty.free).toMatch(/подписк/);
  });
});
