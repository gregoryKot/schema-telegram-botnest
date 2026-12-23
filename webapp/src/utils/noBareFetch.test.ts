// Гейт: запрос сайта и shared идёт через fetchWithTimeout (или клиент на нём).
// Голый fetch при зависшей сети крутит кнопку бесконечно.
import { readdirSync, readFileSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { describe, expect, it } from 'vitest';

const BARE = /(?<![\w.])(?:(?:window|globalThis)\.)?fetch\(/;
const HELPER = 'fetchWithTimeout.ts';

const hasBareFetch = (source: string) =>
  source.split('\n').some((line) => !/^\s*(\/\/|\*|\/\*)/.test(line) && BARE.test(line.replace(/\/\/ .*$/, '')));

function sources(dir: string): string[] {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = join(dir, e.name);
    if (e.isDirectory()) return e.name === 'node_modules' || e.name === 'test-support' ? [] : sources(path);
    return /\.tsx?$/.test(e.name) && !/\.(test|test-helpers)\./.test(e.name) && e.name !== HELPER ? [path] : [];
  });
}

describe('голый fetch', () => {
  it('распознаётся, а обёртки и комментарии — нет', () => {
    expect(hasBareFetch('const r = await fetch(url);')).toBe(true);
    expect(hasBareFetch('await window.fetch(url)')).toBe(true);
    expect(hasBareFetch('await fetchWithTimeout(url, {}); api.fetch(x)')).toBe(false);
    expect(hasBareFetch('// fetch(url) — пример')).toBe(false);
  });

  it('в webapp и shared его нет', () => {
    const roots = [resolve(__dirname, '..'), resolve(__dirname, '../../../shared/src')];
    const bad = roots.flatMap(sources).filter((p) => hasBareFetch(readFileSync(p, 'utf8')));
    expect(bad).toEqual([]);
  });
});
