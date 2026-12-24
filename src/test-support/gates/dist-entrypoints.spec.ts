// Прод запускает `node dist/main`, ротация ключа — `node dist/cli/…`:
// scripts/write-dist-entrypoints.mjs обязан дать эти файлы после сборки.
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

const ROOT = join(__dirname, '..', '..', '..');
const run = (...args: string[]) =>
  spawnSync(process.execPath, args, { encoding: 'utf8' });

describe('точки входа dist/', () => {
  let dist: string;
  const write = () =>
    run(join(ROOT, 'scripts/write-dist-entrypoints.mjs'), dist);
  beforeEach(() => {
    dist = mkdtempSync(join(tmpdir(), 'dist-entry-'));
    mkdirSync(join(dist, 'src/cli'), { recursive: true });
    writeFileSync(join(dist, 'src/main.js'), "console.log('main')");
  });
  afterEach(() => rmSync(dist, { recursive: true, force: true }));

  it('старые пути запускают собранный код', () => {
    writeFileSync(
      join(dist, 'src/cli/rotate-encryption-key.js'),
      "console.log('rotate')",
    );
    expect(write().status).toBe(0);
    expect(run(join(dist, 'main')).stdout).toBe('main\n');
    expect(run(join(dist, 'cli/rotate-encryption-key.js')).stdout).toBe(
      'rotate\n',
    );
  });

  it('сборка не дала файл — ошибка, а не пустой вход', () => {
    const res = write();
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('rotate-encryption-key.js');
  });
});
