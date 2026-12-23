// Обход гейтов переносом строки и переименованием (color-drift, history-sheet,
// hover-only-reveal, persistent-throttle): каждый образец обязан краснеть.
import { runGate } from './gate-sandbox';
import { importExport, loadStringList } from './pattern-loader';

const color = (file: string, code: string) =>
  runGate('check-color-drift.mjs', {
    'scripts/color-drift-baseline.json': '{}',
    [file]: code,
  });

describe('check-color-drift.mjs — обходы', () => {
  it.each([
    [
      'перенос внутри rgba()',
      'webapp/src/a.css',
      '.a { color: rgba(\n  239,\n  68, 68, 0.1); }',
    ],
    [
      'пробелы вместо запятых',
      'webapp/src/a.css',
      '.a { color: rgb(239 68 68 / 10%); }',
    ],
    ['расширение .jsx', 'webapp/src/a.jsx', "export const c = '#ef4444';"],
  ])('%s — exit 1', (_name, file, code) => {
    expect(color(file, code).status).toBe(1);
  });

  it('палитра: токен с переносом значения прощается (контроль)', () => {
    const res = color(
      'webapp/src/index.css',
      ':root {\n  --x:\n    #ef4444;\n}\n',
    );
    expect(res.status).toBe(0);
  });
});

describe('check-history-sheet.mjs — обходы', () => {
  const run = (code: string) =>
    runGate('check-history-sheet.mjs', {
      'scripts/history-sheet-baseline.json': '{}',
      'webapp/src/A.tsx': code,
    });

  it('рамка под чужим именем — exit 1', () => {
    const res = run(
      "import { ExScreen as Screen } from './ex';\nexport function A() {\n  return <Screen />;\n}\n",
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('<ExScreen>');
  });

  it('position и значение на разных строках — exit 1', () => {
    const res = run(
      "export function A() {\n  return <div style={{ position:\n 'fixed', inset:\n 0 }} />;\n}\n",
    );
    expect(res.status).toBe(1);
  });
});

describe('check-hover-only-reveal.mjs — обходы', () => {
  const CSS = '.x { opacity: 0; }\n.row:hover .x { opacity: 1; }\n';

  it.each([
    [
      'стили в .ts рядом',
      'webapp/src/styles.ts',
      `export const S = \`${CSS}\`;\n`,
    ],
    [
      'константа с типом',
      'webapp/src/A.tsx',
      `const S: string = \`${CSS}\`;\n`,
    ],
    ['String.raw', 'webapp/src/A.tsx', `const S = String.raw\`${CSS}\`;\n`],
  ])('%s — exit 1', (_name, file, code) => {
    const res = runGate('check-hover-only-reveal.mjs', { [file]: code });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('.x');
  });
});

describe('check-persistent-throttle.mjs — обходы', () => {
  const run = (file: string, code: string) =>
    runGate(
      'check-persistent-throttle.mjs',
      { 'scripts/persistent-throttle-baseline.json': '{}', [file]: code },
      { git: true },
    );
  const ctl = (imports: string, method: string) =>
    `import { ${imports} } from '@nestjs/common';\n@Controller('api/x')\nexport class X {\n${method}\n}\n`;

  it.each([
    [
      'Throttle и Post под чужими именами',
      'src/a.controller.ts',
      "import { Throttle as Limit } from '@nestjs/throttler';\n" +
        ctl('Controller, Post as P', "  @P('code') @Limit({})\n  code() {}"),
    ],
    [
      'файл не *.controller.ts',
      'src/a.ts',
      ctl('Controller, Post', "  @Post('code') @Throttle({})\n  code() {}"),
    ],
    [
      'вызов перенесён по точке',
      'src/a.controller.ts',
      ctl(
        'Controller, Post',
        "  @Post('code')\n  code() { this.totp\n    .disable(1); }",
      ),
    ],
  ])('%s — exit 1', (_name, file, code) => {
    const res = run(file, code);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('POST /api/x/code');
  });
});

describe('модули обходов напрямую', () => {
  it('unalias переписывает только перечисленные имена в декораторах и тегах', () => {
    const src =
      "import { Throttle as L, Get as G } from 'x';\n@L() @Lx() <L/> L @G()";
    const out = importExport(
      'gate-unalias.mjs',
      'unalias',
      `(fn) => fn(${JSON.stringify(src)}, ['Throttle'])`,
    );
    expect(JSON.parse(out)).toBe(
      "import { Throttle as L, Get as G } from 'x';\n@Throttle() @Lx() <Throttle/> L @G()",
    );
  });

  it('контроллерные декораторы, чьи псевдонимы разворачиваются', () => {
    expect(
      loadStringList('persistent-throttle-files.mjs', 'DECORATORS'),
    ).toContain('Throttle');
  });
});

describe('history-sheet-source.mjs', () => {
  it('matchBrace не режет по скобке внутри строки', () => {
    const out = importExport(
      'history-sheet-source.mjs',
      'matchBrace',
      `(fn) => fn("{'}'}", 0)`,
    );
    expect(JSON.parse(out)).toBe(4);
  });
});
