import { describe, it, expect, vi } from 'vitest';
import { retryOnce } from './retryOnce';

describe('retryOnce', () => {
  it('первый сбой — повтор отдаёт результат', async () => {
    const load = vi
      .fn()
      .mockRejectedValueOnce(new Error('502'))
      .mockResolvedValue([1]);
    await expect(retryOnce(load, 0)).resolves.toEqual([1]);
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('удача с первого раза — без повтора', async () => {
    const load = vi.fn().mockResolvedValue([1]);
    await expect(retryOnce(load, 0)).resolves.toEqual([1]);
    expect(load).toHaveBeenCalledTimes(1);
  });

  it('два сбоя подряд — ошибка доходит до вызывающего', async () => {
    const load = vi.fn().mockRejectedValue(new Error('502'));
    await expect(retryOnce(load, 0)).rejects.toThrow('502');
    expect(load).toHaveBeenCalledTimes(2);
  });
});
