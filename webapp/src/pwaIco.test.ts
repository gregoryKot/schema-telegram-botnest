// favicon.ico (scripts/pwa-ico.mjs): контейнер собирается из PNG — исполняем с подменённым sharp.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const source = readFileSync(resolve(__dirname, '../../scripts/pwa-ico.mjs'), 'utf8')
  .replace(/^import .*$/gm, '')
  .replace('export async function', 'async function');

describe('pwa-ico.mjs', () => {
  it('заголовок ICO: число картинок, их стороны, длины и смещения', async () => {
    let file: Buffer = Buffer.alloc(0);
    const sharp = () => ({
      resize: (size: number) => ({ png: () => ({ toBuffer: async () => Buffer.alloc(size, size) }) }),
    });
    const write = (_path: string, data: Buffer) => { file = data; };
    const writeIco = new Function('sharp', 'writeFileSync', `${source}\nreturn writeIco;`)(sharp, write);
    await writeIco('<svg/>', [16, 32], 'x.ico');

    expect([file.readUInt16LE(2), file.readUInt16LE(4)]).toEqual([1, 2]);
    const entry = (i: number) => {
      const at = 6 + 16 * i;
      return { side: file[at], length: file.readUInt32LE(at + 8), offset: file.readUInt32LE(at + 12) };
    };
    expect(entry(0)).toEqual({ side: 16, length: 16, offset: 38 });
    expect(entry(1)).toEqual({ side: 32, length: 32, offset: 54 });
    expect(file.length).toBe(86);
  });
});
