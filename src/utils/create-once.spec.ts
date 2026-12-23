import type { PrismaService } from '../prisma/prisma.service';
import { createOnce } from './create-once';

// Повтор на живой базе — test/create-request-key.e2e-spec.ts; здесь — исходы.
const taken = Object.assign(new Error('unique'), { code: 'P2002' });
const row = { id: 7 };
const run = (create: jest.Mock, findFirst: jest.Mock, requestKey?: string) =>
  createOnce({ create, findFirst } as unknown as PrismaService['userLetter'], {
    userId: 1n,
    requestKey,
    text: 'т',
  });

describe('createOnce', () => {
  it('ключ занят своей строкой — возвращает её, ищет вместе с userId', async () => {
    const find = jest.fn().mockResolvedValue(row);
    const create = jest.fn().mockRejectedValue(taken);
    await expect(run(create, find, 'k')).resolves.toBe(row);
    expect(find).toHaveBeenCalledWith({
      where: { userId: 1n, requestKey: 'k' },
    });
  });

  it('ключ занят чужой строкой — ошибка, чужое не отдаётся', async () => {
    const create = jest.fn().mockRejectedValue(taken);
    await expect(
      run(create, jest.fn().mockResolvedValue(null), 'k'),
    ).rejects.toBe(taken);
  });

  it('без ключа и при другой ошибке — ошибка как есть, без поиска', async () => {
    const find = jest.fn();
    const down = new Error('db down');
    await expect(run(jest.fn().mockRejectedValue(taken), find)).rejects.toBe(
      taken,
    );
    await expect(
      run(jest.fn().mockRejectedValue(down), find, 'k'),
    ).rejects.toBe(down);
    expect(find).not.toHaveBeenCalled();
  });
});
