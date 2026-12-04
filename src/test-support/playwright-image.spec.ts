// Браузеры в CI — только из образа Playwright: apt-зеркало раннера медленное и
// красило browser-smoke. Тег образа совпадает с версией @playwright/test.
import { readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

const ROOT = join(__dirname, '..', '..');
const WORKFLOWS = join(ROOT, '.github', 'workflows');

function workflows(): { file: string; text: string }[] {
  return readdirSync(WORKFLOWS)
    .filter((f) => f.endsWith('.yml'))
    .map((file) => ({
      file,
      text: readFileSync(join(WORKFLOWS, file), 'utf8'),
    }));
}

describe('браузеры Playwright в CI', () => {
  it('ни один workflow не ставит браузеры сам', () => {
    for (const { file, text } of workflows()) {
      const code = text
        .split('\n')
        .filter((l) => !/^\s*#/.test(l))
        .join('\n');
      expect(`${file}: ${code}`).not.toMatch(/playwright install/);
    }
  });

  it('образ Playwright закреплён версией из package-lock.json во всех джобах', () => {
    const lock = JSON.parse(
      readFileSync(join(ROOT, 'package-lock.json'), 'utf8'),
    );
    const version = lock.packages['node_modules/@playwright/test'].version;
    const tags = workflows().flatMap(({ file, text }) =>
      [...text.matchAll(/mcr\.microsoft\.com\/playwright:(\S+)/g)].map(
        (m) => `${file}: ${m[1]}`,
      ),
    );
    expect(tags.filter((t) => t.startsWith('ci.yml'))).not.toHaveLength(0);
    expect(tags.filter((t) => t.startsWith('nightly.yml'))).toHaveLength(2);
    for (const t of tags) expect(t).toMatch(new RegExp(`: v${version}-noble$`));
  });
});
