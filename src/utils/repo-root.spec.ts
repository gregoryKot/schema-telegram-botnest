import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { repoRoot } from './repo-root';

describe('repoRoot', () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'repo-root-'));
    writeFileSync(join(root, 'package.json'), '{}');
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  it.each(['src/utils', 'dist/src/utils'])('из %s — один корень', (dir) => {
    mkdirSync(join(root, dir), { recursive: true });
    expect(repoRoot(join(root, dir))).toBe(root);
  });

  it('package.json выше нет — ошибка, а не чужой каталог', () => {
    expect(() => repoRoot('/')).toThrow('package.json не найден');
  });
});
