import { mkdtempSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { join } from 'path';
import { waitForStop } from './stand-watch';

const stopFile = () => join(mkdtempSync(join(tmpdir(), 'stand-')), 'stop');

describe('waitForStop', () => {
  it('выходит штатно, когда стоп-файл есть', async () => {
    const f = stopFile();
    writeFileSync(f, '');
    await expect(
      waitForStop({ $queryRaw: jest.fn() } as never, f, 1000),
    ).resolves.toBeUndefined();
  });

  it('срок вышел — явная ошибка со стоп-файлом', async () => {
    const f = stopFile();
    await expect(
      waitForStop({ $queryRaw: jest.fn() } as never, f, -1),
    ).rejects.toThrow(/вышел срок/);
  });

  it('база недоступна — ошибка с причиной и cause', async () => {
    jest.spyOn(console, 'error').mockImplementation(() => undefined);
    const boom = new Error('db down');
    const q = jest.fn().mockRejectedValue(boom);
    const err = await waitForStop({ $queryRaw: q } as never, stopFile(), 60_000)
      .then(() => null)
      .catch((e: Error) => e);
    expect(err?.message).toContain('db down');
    expect(err?.cause).toBe(boom);
  }, 15_000);
});
