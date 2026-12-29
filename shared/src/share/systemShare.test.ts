// @vitest-environment jsdom
// Шторка, которая не отвечает, не держит кнопку; повтор во время открытия — не сбой.
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { systemShare } from './systemShare';

const share = vi.fn();
let now = 1_000_000;

beforeEach(() => {
  now += 60_000;
  vi.spyOn(Date, 'now').mockImplementation(() => now);
  share.mockReset();
  Object.defineProperty(navigator, 'share', {
    value: share,
    configurable: true,
  });
});
afterEach(() => {
  vi.restoreAllMocks();
  Reflect.deleteProperty(navigator, 'share');
});

describe('systemShare', () => {
  it('шторка молчит — кнопку всё равно отпускают; позже можно попробовать снова', async () => {
    share.mockReturnValue(new Promise(() => {}));
    const handOff = vi.fn();
    void systemShare({ text: 'т' }, handOff);
    expect(handOff).toHaveBeenCalledTimes(1);

    const early = systemShare({ text: 'т' }, handOff);
    await expect(early).rejects.toMatchObject({ name: 'AbortError' });
    expect(share).toHaveBeenCalledTimes(1);

    now += 2000;
    share.mockRejectedValue(new DOMException('busy', 'InvalidStateError'));
    await expect(systemShare({ text: 'т' })).rejects.toMatchObject({
      name: 'InvalidStateError',
    });
    expect(share).toHaveBeenCalledTimes(2);
  });

  it('после отмены следующая попытка идёт сразу', async () => {
    share.mockRejectedValueOnce(new DOMException('x', 'AbortError'));
    await expect(systemShare({ text: 'т' })).rejects.toBeTruthy();
    share.mockResolvedValueOnce(undefined);
    await expect(systemShare({ text: 'т' })).resolves.toBeUndefined();
  });
});
