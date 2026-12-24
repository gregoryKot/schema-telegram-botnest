// Тест гейта check-src-directions.mjs — встречные импорты каталогов src/.
import { readFileSync } from 'fs';
import { join } from 'path';
import { cleanupTmp, runGate } from './gate-sandbox';

const GATE = 'check-src-directions.mjs';
const BASELINE = 'scripts/src-directions-baseline.json';
const CYCLE = {
  'src/a/one.ts': "import { two } from '../b/two';\nexport const one = two;\n",
  'src/b/two.ts': 'export const two = 2;\n',
  'src/b/back.ts': "export { one } from '../a/one';\n",
};

describe(GATE, () => {
  it('новая встречная пара — exit 1 с файлами обеих сторон', () => {
    const res = runGate(GATE, CYCLE);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('новая встречная зависимость: a <-> b');
    expect(res.stderr).toContain('src/b/back.ts');
  });

  it('пара из бейслайна — exit 0', () => {
    const res = runGate(GATE, {
      ...CYCLE,
      [BASELINE]: '{"a <-> b":"долг"}',
    });
    expect(res.status).toBe(0);
  });

  it('одно направление, корень src/ и спеки пару не образуют', () => {
    const res = runGate(GATE, {
      'src/a/one.ts': "import '../b/two';\nimport '../main';\n",
      'src/b/two.ts': 'export const two = 2;\n',
      'src/b/two.spec.ts': "import '../a/one';\n",
      'src/main.ts': "import './a/one';\n",
    });
    expect(res.status).toBe(0);
  });

  it('разорванная пара в бейслайне — exit 1, --update её убирает', () => {
    const files = {
      'src/a/one.ts': 'export const one = 1;\n',
      [BASELINE]: '{"a <-> b":"долг"}',
    };
    expect(runGate(GATE, files).status).toBe(1);
    const res = runGate(GATE, files, { args: ['--update'], keepTmp: true });
    expect(res.status).toBe(0);
    expect(readFileSync(join(res.tmp, BASELINE), 'utf8')).toBe('{}\n');
    cleanupTmp(res.tmp);
  });
});
