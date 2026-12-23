// Тест гейта check-type-escape-ratchet.mjs: оба исхода на каждом из трёх счётчиков.
import { mkdirSync, symlinkSync } from 'fs';
import { join } from 'path';
import { runGate, REAL_SCRIPTS_DIR } from './gate-sandbox';

// В песочнице нет node_modules; гейт берёт typescript через createRequire.
const withTs = (tmp: string) => {
  mkdirSync(join(tmp, 'node_modules'), { recursive: true });
  symlinkSync(
    join(REAL_SCRIPTS_DIR, '..', 'node_modules', 'typescript'),
    join(tmp, 'node_modules', 'typescript'),
  );
};

const zero = { asUnknownAs: 0, nonNull: 0, bareDisable: 0 };

const gate = (files: Record<string, string>) =>
  runGate(
    'check-type-escape-ratchet.mjs',
    { 'scripts/type-escape-baseline.json': JSON.stringify(zero), ...files },
    { git: true, setup: withTs },
  );

describe('check-type-escape-ratchet.mjs', () => {
  it.each([
    ['as unknown as', 'const a = b as unknown as string;', '`as unknown as`'],
    ['non-null', 'const a = b!.c;', 'non-null `!`'],
    [
      'eslint-disable без причины',
      '// eslint-disable-next-line no-console\nconsole.log(1);',
      '`eslint-disable` без пояснения',
    ],
  ])('%s — рост, exit 1', (_name, code, label) => {
    const res = gate({ 'webapp/src/a.ts': `${code}\n` });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain(`${label} — 0 → 1`);
  });

  it('пояснение, строки, `!==`, `!:` и тестовые файлы не считаются — exit 0', () => {
    const escape = 'const a = b as unknown as string;\nconst d = e!;\n';
    const res = gate({
      'src/a.ts': [
        '// eslint-disable-next-line no-console -- отладочный вывод',
        'console.log(1);',
        '// Причина строкой выше.',
        '// eslint-disable-next-line no-console',
        "const s = 'x as unknown as y, z!';",
        'const t = `',
        '// eslint-disable-next-line',
        '`;',
        'class A { b!: string; }',
        'const c = !s && s !== "";',
        '',
      ].join('\n'),
      'webapp/src/b.tsx': [
        'export const B = () => (',
        '  <div>',
        '    {/* Причина в два',
        '        ряда без звёздочки. */}',
        '    {/* eslint-disable-next-line no-alert */}',
        '    <p>// eslint-disable</p>',
        '  </div>',
        ');',
        '',
      ].join('\n'),
      'src/a.spec.ts': escape,
      'src/a.test.ts': escape,
      'src/a.e2e-spec.ts': escape,
      'src/a.test-helpers.ts': escape,
      'shared/src/test-support/x.ts': escape,
    });
    expect(res.stdout).toContain('(без роста)');
    expect(res.status).toBe(0);
  });

  it.each([
    ['директива в блоке со второй строки', '/*\n eslint-disable\n*/'],
    [
      'пустой комментарий выше — не причина',
      '// ----\n// eslint-disable-next-line',
    ],
    [
      'хвостовой комментарий соседа — не причина',
      'a(); // вызов\n// eslint-disable-next-line',
    ],
  ])('%s — считается', (_name, code) => {
    const res = gate({ 'game/src/a.ts': `${code}\nb();\n` });
    expect(res.stderr).toContain('без пояснения — 0 → 1');
  });

  it('файл, похожий на тестовый по имени, считается', () => {
    const res = gate({ 'src/contest.ts': 'const d = e!;\n' });
    expect(res.status).toBe(1);
  });
});
