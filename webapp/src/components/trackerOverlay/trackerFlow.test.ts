import { describe, it, expect } from 'vitest';
import { nextUnrated } from './trackerFlow';

const IDS = ['attachment', 'autonomy', 'expression', 'play', 'limits'];

describe('nextUnrated', () => {
  it('идёт вперёд к ближайшей неоценённой, оценённые пропускает', () => {
    expect(nextUnrated(IDS, { autonomy: 4 }, 0, false)).toBe(2);
    expect(nextUnrated(IDS, {}, 1, false)).toBe(2);
  });

  it('без wrap на последней — null; с wrap возвращается к пропущенной раньше', () => {
    expect(nextUnrated(IDS, { attachment: 0 }, 4, false)).toBeNull();
    expect(nextUnrated(IDS, { autonomy: 4, expression: 4, play: 4, limits: 4 }, 4, true)).toBe(0);
  });

  it('все оценены — null даже с wrap; ноль считается «не оценено»', () => {
    const all = Object.fromEntries(IDS.map((id) => [id, 6]));
    expect(nextUnrated(IDS, all, 2, true)).toBeNull();
    expect(nextUnrated(IDS, { ...all, play: 0 }, 0, true)).toBe(3);
  });

  it('текущая только что оценена, а остальные нет — идёт к следующей, не стоит на месте', () => {
    expect(nextUnrated(IDS, { attachment: 8 }, 0, true)).toBe(1);
  });
});
