import { pad } from './pad';

describe('pad', () => {
  it('дополняет нулём до двух знаков и не режет длинные', () => {
    expect(pad(0)).toBe('00');
    expect(pad(7)).toBe('07');
    expect(pad(12)).toBe('12');
    expect(pad(123)).toBe('123');
  });
});
