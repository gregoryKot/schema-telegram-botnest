// scripts/agent/screen-consumers.mjs — экраны реестра, достижимые от изменённого файла по импортам.
import { spawnSync } from 'child_process';
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'fs';
import { tmpdir } from 'os';
import { dirname, join, resolve } from 'path';
import { pathToFileURL } from 'url';

const MOD = resolve(
  __dirname,
  '..',
  '..',
  'scripts',
  'agent',
  'screen-consumers.mjs',
);

function affected(files: Record<string, string>, changed: string[]): string[] {
  const root = mkdtempSync(join(tmpdir(), 'screen-consumers-'));
  try {
    for (const [p, c] of Object.entries(files)) {
      mkdirSync(dirname(join(root, p)), { recursive: true });
      writeFileSync(join(root, p), c);
    }
    const code =
      `import { affectedScreens } from ${JSON.stringify(pathToFileURL(MOD).href)};\n` +
      `console.log(JSON.stringify(affectedScreens(${JSON.stringify(root)}, ${JSON.stringify(changed)})));`;
    const r = spawnSync(process.execPath, ['--input-type=module', '-e', code], {
      encoding: 'utf8',
    });
    return JSON.parse(r.stdout);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
}

const REG =
  "export const SCREENS = [\n  { id: 'a-sheet', file: 'webapp/src/components/A.tsx', kind: 'sheet', route: '/', open: 'x' },\n" +
  "  { id: 'b-sheet', file: 'webapp/src/components/B.tsx', kind: 'sheet', route: '/', open: 'x' },\n];\n";
const FILES = {
  'webapp/src/screens/screenRegistry.ts': REG,
  'webapp/src/components/A.tsx':
    "import { Btn } from './Btn';\nimport '../styles/a.css';\n",
  'webapp/src/components/B.tsx': 'export const B = 1;\n',
  'webapp/src/components/Btn.tsx': "import '../styles/btn.css';\n",
  'webapp/src/styles/a.css': '.a{}',
  'webapp/src/styles/btn.css': '.b{}',
};

describe('screen-consumers', () => {
  it('общий компонент и его стили доходят до экрана транзитивно', () => {
    expect(affected(FILES, ['webapp/src/styles/btn.css'])).toEqual(['a-sheet']);
    expect(affected(FILES, ['webapp/src/components/Btn.tsx'])).toEqual([
      'a-sheet',
    ]);
  });
  it('несвязанный файл не задевает экранов', () => {
    expect(affected(FILES, ['webapp/src/styles/other.css'])).toEqual([]);
  });
});
