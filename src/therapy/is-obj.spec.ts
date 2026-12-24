import { isObj } from './is-obj';

describe('isObj', () => {
  it('пропускает объекты и массивы, отсекает null и примитивы', () => {
    expect([{}, []].every(isObj)).toBe(true);
    expect([null, undefined, 1, 'a', true].some(isObj)).toBe(false);
  });
});
