// Превью ссылки на продукт (scripts/generate-og-app.mjs): скрипт исполняется с подменённым браузером.
import { describe, it, expect } from 'vitest';
import { existsSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { brandMarkSvg } from '../../shared/src/share/kit/brandMark';

const SCRIPTS = resolve(__dirname, '../../scripts');
const source = readFileSync(join(SCRIPTS, 'generate-og-app.mjs'), 'utf8')
  .replace(/^import .*$/gm, '')
  .replaceAll('import.meta.dirname', JSON.stringify(SCRIPTS));

describe('generate-og-app.mjs', () => {
  it('снимает 1200×630 в тот файл, на который ссылается og:image, со знаком на белом', async () => {
    const shot: { viewport?: unknown; html?: string; path?: string } = {};
    const page = {
      setContent: async (html: string) => { shot.html = html; },
      evaluate: async () => {},
      screenshot: async ({ path }: { path: string }) => { shot.path = path; },
    };
    const chromium = {
      launch: async () => ({
        newPage: async ({ viewport }: { viewport: unknown }) => { shot.viewport = viewport; return page; },
        close: async () => {},
      }),
    };
    const run = Object.getPrototypeOf(async () => {}).constructor as new (...a: string[]) => (...a: unknown[]) => Promise<void>;
    await new run('chromium', 'readFileSync', 'join', 'brandMarkSvg', source)(chromium, readFileSync, join, brandMarkSvg);

    expect(shot.viewport).toEqual({ width: 1200, height: 630 });
    expect(shot.html).toContain('data:font/woff2;base64,');
    // Знак — шапкой и крупной плиткой, дословно из модуля.
    expect(shot.html!.split(brandMarkSvg())).toHaveLength(3);
    const file = shot.path!.split('/').pop()!;
    expect(existsSync(shot.path!)).toBe(true);
    expect(readFileSync(resolve(__dirname, '../index.html'), 'utf8')).toContain(`https://schemehappens.ru/${file}`);
  });
});
