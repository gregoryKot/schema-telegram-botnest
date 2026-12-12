/// <reference types="node" />
// Т8 (Б): ручка терапевта, которая берёт клиента (параметр `UserId`), кладёт его в путь и тело
// только через clientCode. Новый метод с сырым id ушёл бы мимо кода — краснеет здесь.
import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const ROOT = join(__dirname, '..', '..', '..');
const DIRS = ['shared/src', 'webapp/src'];
const TEST = /\.(test|spec)\.tsx?$|\.test-helpers\./;

function walk(dir: string, acc: string[] = []): string[] {
  for (const name of readdirSync(dir)) {
    const p = join(dir, name);
    if (statSync(p).isDirectory()) {
      if (name !== 'node_modules') walk(p, acc);
    } else if (/\.tsx?$/.test(name) && !TEST.test(name)) acc.push(p);
  }
  return acc;
}

/** Параметры `UserId`, которые попали в шаблон пути или в тело без clientCode. */
function rawClientIds(src: string): string[] {
  const params = new Set(
    [...src.matchAll(/\b(\w+)\??: UserId\b/g)].map((m) => m[1]),
  );
  return [...params].filter(
    (p) =>
      new RegExp(`\\$\\{\\s*${p}\\s*\\}`).test(src) || // `/notes/${clientId}`
      new RegExp(`[{,]\\s*${p}\\s*[,}]`).test(src), // { clientId, name }
  );
}

const apiFiles = DIRS.flatMap((d) => walk(join(ROOT, d)))
  .filter((p) => readFileSync(p, 'utf8').includes('/api/therapy'))
  .filter((p) => /Api\.ts$|[/\\]api\.ts$/.test(p))
  .map((p) => relative(ROOT, p));

describe('id клиента в ручках терапевта — через clientCode', () => {
  it('модули ручек найдены (иначе проверка вечнозелёная)', () => {
    expect(apiFiles).toEqual(
      expect.arrayContaining([
        'shared/src/therapy/therapistClientApi.ts',
        'shared/src/therapy/plan/planApi.ts',
        'shared/src/therapy/plan/planWorkApi.ts',
        'shared/src/api/entryApi.ts',
        'webapp/src/api.ts',
      ]),
    );
  });

  it.each(apiFiles)('%s', (file) => {
    const src = readFileSync(join(ROOT, file), 'utf8');
    expect({ file, raw: rawClientIds(src) }).toEqual({ file, raw: [] });
  });

  it('образец: сырой id в пути и в теле краснеет, через clientCode — нет', () => {
    const bad = [
      'get: (clientId: UserId) => t.get(`/api/therapy/notes/${clientId}`)',
      'save: (clientId: UserId, name: string) => t.postJson(BASE, { clientId, name })',
    ];
    for (const src of bad) expect(rawClientIds(src)).toEqual(['clientId']);
    const good =
      'get: (clientId: UserId) => t.get(`/api/therapy/notes/${clientCode(clientId)}`)';
    expect(rawClientIds(good)).toEqual([]);
  });
});
