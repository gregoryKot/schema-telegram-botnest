// Тест Книги стиля (scripts/style-book-doc.mjs --check): каждый названный токен объявлен
// в CSS, а docs/STYLE.md равен выводу генератора. Оба исхода.
import { readFileSync } from 'fs';
import { join } from 'path';
import { runGate } from './gate-sandbox';

const GATE = 'style-book-doc.mjs';
const BOOK = 'shared/src/theme/style-book.json';
const DOC = 'docs/STYLE.md';
const TYPE = 'shared/src/theme/type.css';
const INDEX = 'webapp/src/index.css';
const SHEET = 'shared/src/theme/paperSheet.ts';

const real = (path: string) => readFileSync(join(process.cwd(), path), 'utf8');
const files = Object.fromEntries(
  [
    BOOK,
    DOC,
    TYPE,
    INDEX,
    'shared/src/theme/tokens.css',
    'webapp/src/styles/cabinet.css',
    'webapp/src/styles/paper.css',
    'shared/src/theme/paperHue.ts',
    SHEET,
  ].map((path) => [path, real(path)]),
);
const check = (patch: Record<string, string> = {}) =>
  runGate(GATE, { ...files, ...patch }, { args: ['--check'] });

describe('style-book-doc.mjs', () => {
  it('дерево репозитория: токены объявлены и STYLE.md свежий', () => {
    const res = check();
    expect(res.stderr).toBe('');
    expect(res.status).toBe(0);
  });

  it('STYLE.md короткий и называет высоту нижнего меню', () => {
    expect(real(DOC).split('\n').length).toBeLessThanOrEqual(200);
    expect(real(DOC)).toContain('нижний таб-бар h52');
  });

  it('у каждого исключения есть категория и живой адрес', () => {
    type Exception = {
      code: string;
      category?: string;
      places?: { file: string; selector: string }[];
    };
    const { exceptions } = JSON.parse(real(BOOK)) as {
      exceptions: Exception[];
    };
    expect(exceptions.filter((e) => !e.category)).toEqual([]);
    expect(exceptions.filter((e) => !e.places?.length)).toEqual([]);
    const dead = exceptions
      .flatMap((e) => e.places ?? [])
      .filter((p) => !real(p.file).includes(p.selector));
    expect(dead).toEqual([]);
  });

  it.each([
    ['число листа сменилось', '[0.93, 0.04]', '[0.93, 0.05]', 'разошёлся'],
    ['у оттенка пропала строка листа', 'peach: [', 'gone: [', 'peach'],
  ])(
    'scripts/style-book-guide-colors.mjs: %s — красный',
    (_n, from, to, expected) => {
      const res = check({ [SHEET]: files[SHEET].replace(from, to) });
      expect(res.status).toBe(1);
      expect(res.stderr).toContain(expected);
    },
  );

  it('STYLE.md поправлен руками — красный', () => {
    const res = check({ [DOC]: files[DOC] + 'своя строка\n' });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('разошёлся');
  });

  // Значения из CSS читает движок рядом с генератором.
  it('scripts/style-book-values.mjs: значение сменилось, STYLE.md старый — красный', () => {
    const res = check({
      [INDEX]: files[INDEX].replace('--menu-w: 220px', '--menu-w: 230px'),
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('разошёлся');
  });

  it.each([
    ['токен убран из CSS', INDEX, '--page-max: 1200px;', ''],
    [
      'токен объявлен только в тёмной теме',
      INDEX,
      '--dialog-max: 440px;',
      '} html[data-theme="dark"] { --dialog-max: 440px;',
    ],
  ])('%s — красный с именем', (_n, path, from, to) => {
    const res = check({ [path]: files[path].replace(from, to) });
    expect(res.status).toBe(1);
    expect(res.stderr).toMatch(/токен --(page|dialog)-max .* не объявлен/);
  });

  it('роль в type.css без строки в Книге — красный', () => {
    const res = check({
      [TYPE]: files[TYPE] + ':root { --type-huge: 400 5rem serif; }\n',
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('--type-huge');
  });
});
