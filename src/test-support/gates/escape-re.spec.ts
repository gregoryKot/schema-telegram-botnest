// scripts/escape-re.mjs: общий экранировщик гейтов.
import { spawnSync } from 'child_process';
import { join } from 'path';
import { pathToFileURL } from 'url';
import { REAL_SCRIPTS_DIR } from './gate-sandbox';

const MODULE_URL = pathToFileURL(join(REAL_SCRIPTS_DIR, 'escape-re.mjs')).href;

describe('escape-re.mjs', () => {
  it('регэксп из результата находит исходную строку буквально', () => {
    const res = spawnSync(
      'node',
      [
        '--input-type=module',
        '-e',
        `import { escapeRe } from ${JSON.stringify(MODULE_URL)};
         const s = String.raw\`a.b*c+d?e^f$g{h}i(j)k|l[m]n\\o\`;
         const re = new RegExp('^' + escapeRe(s) + '$');
         process.stdout.write(String(re.test(s) && !re.test(s.replace('.', 'x'))));`,
      ],
      { encoding: 'utf8' },
    );
    expect(res.stderr).toBe('');
    expect(res.stdout).toBe('true');
  });
});
