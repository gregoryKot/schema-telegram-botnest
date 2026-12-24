// Тест гейта check-dead-exports.mjs (правило №11): мёртвая функция в живом
// файле мимо check-dead-files. Оба исхода плюс образцы обхода — формы, которыми
// экспорт выглядит живым, не будучи им (и наоборот).
import { mkdirSync, readFileSync, symlinkSync, writeFileSync } from 'fs';
import { dirname, join } from 'path';
import { cleanupTmp, runGate, type RunGateOptions } from './gate-sandbox';

const BASELINE = 'scripts/dead-exports-baseline.json';
const withTypescript: RunGateOptions['setup'] = (tmp) => {
  mkdirSync(join(tmp, 'node_modules'));
  symlinkSync(
    dirname(require.resolve('typescript/package.json')),
    join(tmp, 'node_modules', 'typescript'),
  );
};

/** Что гейт счёл мёртвым на этих файлах (через --update). */
function deadIn(files: Record<string, string>): Record<string, string> {
  const res = runGate('check-dead-exports.mjs', files, {
    setup: withTypescript,
    args: ['--update'],
    keepTmp: true,
  });
  try {
    expect(res.stderr).toBe('');
    return JSON.parse(readFileSync(join(res.tmp, BASELINE), 'utf8')) as Record<
      string,
      string
    >;
  } finally {
    cleanupTmp(res.tmp);
  }
}

const check = (
  files: Record<string, string>,
  baseline: Record<string, string>,
) =>
  runGate(
    'check-dead-exports.mjs',
    { ...files, [BASELINE]: JSON.stringify(baseline) },
    { setup: withTypescript },
  );

const LIB = 'export const used = 1;\nexport const extra = 2;\n';
const MAIN = "import { used } from './lib';\nconsole.log(used);\n";

describe('check-dead-exports.mjs', () => {
  it('новый мёртвый экспорт — красный, известный — зелёный', () => {
    const files = { 'src/lib.ts': LIB, 'src/main.ts': MAIN };
    const red = check(files, {});
    expect(red.status).toBe(1);
    expect(red.stderr).toContain('src/lib.ts#extra (unused)');
    expect(check(files, { 'src/lib.ts#extra': 'unused' }).status).toBe(0);
  });

  it('смена вида unused ↔ test-only — сообщение без падения', () => {
    const files = { 'src/lib.ts': LIB, 'src/main.ts': MAIN };
    const res = check(files, { 'src/lib.ts#extra': 'test-only' });
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('src/lib.ts#extra: test-only → unused');
  });

  it('запись бейслайна, ставшая живой, — красная', () => {
    const files = { 'src/lib.ts': LIB, 'src/main.ts': MAIN };
    const res = check(files, {
      'src/lib.ts#extra': 'unused',
      'src/lib.ts#used': 'unused',
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('src/lib.ts#used');
  });

  it('потребитель только в тестах — test-only; потребитель из scripts/ — живой', () => {
    expect(
      deadIn({
        'src/lib.ts': LIB,
        'src/lib.spec.ts':
          "import { used, extra } from './lib';\nit(used, extra);\n",
        'scripts/run.mjs': "import { used } from '../src/lib';\nused();\n",
      }),
    ).toEqual({ 'src/lib.ts#extra': 'test-only' });
  });

  it('реэкспорт без потребителя, неиспользуемый импорт и рекурсия не оживляют', () => {
    expect(
      deadIn({
        'shared/src/a.ts':
          'export const one = 1;\nexport function two() { return two(); }\n',
        'shared/src/index.ts':
          "export { one } from './a';\nexport * from './a';\n",
        'shared/src/barrel2.ts':
          "import { one } from './a';\nexport { one };\n",
        'webapp/src/main.ts': "import { two } from '../../shared/src/a';\n",
      }),
    ).toEqual({
      'shared/src/a.ts#one': 'unused',
      'shared/src/a.ts#two': 'unused',
    });
  });

  it('цепочка barrel: export *, переименование, export * as и default доходят до объявления', () => {
    expect(
      deadIn({
        'shared/src/a.ts':
          'export const one = 1;\nconst two = 2;\nexport default two;\n',
        'shared/src/b.ts': 'export const three = 3;\n',
        'shared/src/mid.ts':
          "export * from './a';\nexport { default as dos } from './a';\nexport * as bee from './b';\n",
        'shared/src/index.ts': "export * from './mid';\n",
        'src/main.ts':
          "import { one, dos, bee } from '../shared/src';\nconsole.log(one, dos, bee.three);\n",
      }),
    ).toEqual({});
  });

  it('dynamic import, lazy, require, ns.member и typeof import берут только названное', () => {
    const lib = ['a', 'b', 'c', 'd', 'e', 'dead']
      .map((n) => `export const ${n} = 1;`)
      .join('\n');
    expect(
      deadIn({
        'webapp/src/lib.ts': `${lib}\n`,
        'webapp/src/Page.tsx':
          'export default function Page() { return null; }\n',
        'webapp/src/main.tsx': [
          "import * as ns from './lib';",
          "const Page = lazy(() => import('./Page'));",
          "const L = lazy(() => import('./lib').then((m) => ({ default: m.a })));",
          "async function f() { const { b } = await import('./lib'); return b; }",
          "const c = require('./lib').c;",
          "let d: import('./lib').d;",
          'console.log(ns.e, Page, L, f, c, d);',
        ].join('\n'),
      }),
    ).toEqual({ 'webapp/src/lib.ts#dead': 'unused' });
  });

  it('lazy(() => import()) без then берёт только default', () => {
    expect(
      deadIn({
        'webapp/src/Page.tsx': 'export default 1;\nexport const extra = 1;\n',
        'webapp/src/main.tsx': "boot(React.lazy(() => import('./Page')));\n",
      }),
    ).toEqual({ 'webapp/src/Page.tsx#extra': 'unused' });
  });

  it('build/public внутри src — обычный код; соседний декларатор — ссылка', () => {
    expect(
      deadIn({
        'shared/src/build/a.ts': 'export const one = 1, two = one;\n',
        'shared/src/public/b.ts': 'export const three = 3;\n',
        'dist/c.js': "import { two } from '../shared/src/build/a';\ntwo();\n",
      }),
    ).toEqual({
      'shared/src/build/a.ts#two': 'unused',
      'shared/src/public/b.ts#three': 'unused',
    });
  });

  it('namespace целиком и непонятный import() оживляют модуль', () => {
    expect(
      deadIn({
        'src/a.ts': 'export const x = 1;\n',
        'src/b.ts': 'export const y = 1;\n',
        'src/main.ts':
          "import * as a from './a';\nregister(a);\nload(import('./b'));\n",
      }),
    ).toEqual({});
  });

  it('алиасы tsconfig, DI NestJS и использование внутри файла — живые', () => {
    expect(
      deadIn({
        'tsconfig.json':
          '{ "compilerOptions": { "paths": { "@app/*": ["./src/*"] } } }',
        'src/a.service.ts':
          '@Injectable()\nexport class AService {}\nexport const LIMIT = 1;\nexport type Id = string;\nconst f = (id: Id) => [id, LIMIT];\n',
        'src/a.module.ts':
          "import { AService } from '@app/a.service';\n@Module({ providers: [AService] })\nexport class AModule {}\n",
        'src/main.ts':
          "import { AModule } from './a.module.js';\nboot(AModule);\n",
      }),
    ).toEqual({});
  });

  it.each([
    'dead-exports-rules.mjs',
    'dead-exports-refs.mjs',
    'dead-exports-dynamic.mjs',
    'dead-exports-graph.mjs',
  ])('сломанный модуль %s роняет гейт, а не пропускает всё', (name) => {
    const res = runGate(
      'check-dead-exports.mjs',
      { 'src/lib.ts': LIB, [BASELINE]: '{}' },
      {
        setup: (tmp) => {
          withTypescript(tmp);
          writeFileSync(
            join(tmp, 'scripts', name),
            'throw new Error("broken");\n',
          );
        },
      },
    );
    expect(res.status).not.toBe(0);
    expect(res.stderr).toContain(name);
  });
});
