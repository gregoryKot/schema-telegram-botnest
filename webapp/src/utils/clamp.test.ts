import { describe, expect, it } from 'vitest';
import { clamp } from '../../../shared/src/utils/clamp';

describe('clamp', () => {
  it('держит число в границах, перевёрнутые границы — нижняя', () => {
    expect(clamp(5, 0, 10)).toBe(5);
    expect(clamp(-1, 0, 10)).toBe(0);
    expect(clamp(11, 0, 10)).toBe(10);
    expect(clamp(5, 3, 1)).toBe(3);
  });
});
