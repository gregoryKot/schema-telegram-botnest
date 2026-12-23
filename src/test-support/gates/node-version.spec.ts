// Версия Node — одна: `.nvmrc`. engines, Dockerfile, CI и @types/node сверяются с ней.
import { readFileSync, readdirSync } from 'fs';
import { join } from 'path';

const ROOT = join(__dirname, '../../..');
const read = (path: string) => readFileSync(join(ROOT, path), 'utf8');
const major = read('.nvmrc').trim();
const pkg = (dir: string) =>
  JSON.parse(read(join(dir, 'package.json'))) as {
    engines?: { node?: string };
    devDependencies: Record<string, string>;
  };

describe('версия Node', () => {
  it('в .nvmrc — мажор числом, engines совпадает', () => {
    expect(major).toMatch(/^\d+$/);
    expect(pkg('.').engines?.node).toBe(`${major}.x`);
  });

  it('все стадии Dockerfile на ней', () => {
    const images = [...read('Dockerfile').matchAll(/^FROM node:(\S+)/gm)];
    expect(images.length).toBeGreaterThan(0);
    for (const [, tag] of images) expect(tag).toBe(`${major}-slim`);
  });

  it('каждый setup-node читает .nvmrc, литералов версии нет', () => {
    const dir = '.github/workflows';
    for (const file of readdirSync(join(ROOT, dir))) {
      const yaml = read(join(dir, file));
      const setups = yaml.match(/uses: actions\/setup-node@/g) ?? [];
      const sources = yaml.match(/node-version-file: \.nvmrc$/gm) ?? [];
      expect([file, sources.length]).toEqual([file, setups.length]);
      expect([file, /^\s*node-version:/m.test(yaml)]).toEqual([file, false]);
    }
  });

  it.each(['.', 'webapp', 'shared'])('типы под рантайм: %s', (dir) => {
    expect(pkg(dir).devDependencies['@types/node']).toMatch(
      new RegExp(`^\\^${major}\\.`),
    );
  });
});
