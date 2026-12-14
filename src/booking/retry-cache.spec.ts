import { cachedUnlessEmpty } from './retry-cache';

describe('cachedUnlessEmpty', () => {
  it('непустой результат кэшируется, пустой — нет', async () => {
    const load = jest
      .fn<Promise<string | null>, []>()
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce('cal')
      .mockResolvedValue('other');
    const get = cachedUnlessEmpty(load, (v) => !v);
    expect(await get()).toBeNull();
    expect(await get()).toBe('cal');
    expect(await get()).toBe('cal');
    expect(load).toHaveBeenCalledTimes(2);
  });
});

describe('cachedUnlessEmpty.reset', () => {
  it('после reset успех загружается заново', async () => {
    const load = jest
      .fn<Promise<string>, []>()
      .mockResolvedValueOnce('old')
      .mockResolvedValue('new');
    const get = cachedUnlessEmpty(load, (v) => !v);
    expect(await get()).toBe('old');
    get.reset();
    expect(await get()).toBe('new');
    expect(load).toHaveBeenCalledTimes(2);
  });
});
