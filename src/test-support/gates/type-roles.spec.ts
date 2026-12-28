// Тест гейта check-type-roles.mjs: шрифт в .css и в style .tsx берётся из роли
// `font: var(--type-…)` или inherit; долг файла не растёт. Оба исхода и исключения.
import { readFileSync } from 'fs';
import { join } from 'path';
import { cleanupTmp, runGate } from './gate-sandbox';
import { loadRegexList } from './pattern-loader';

const GATE = 'check-type-roles.mjs';
const files = (css: string, tsx = '') => ({
  'webapp/src/a.css': css + '\n',
  'webapp/src/c.tsx': tsx + '\n',
  'shared/src/b.css': '.k { color: red; }\n',
});
const run = (
  css: string,
  tsx = '',
  baseline: Record<string, number> = {},
  extra: Record<string, string> = {},
) =>
  runGate(GATE, {
    ...files(css, tsx),
    ...extra,
    'scripts/type-roles-baseline.json': JSON.stringify(baseline),
  });

describe('check-type-roles.mjs', () => {
  it.each([
    ['кегль числом', 'font-size: 0.8125rem'],
    ['кегль токеном шкалы', 'font-size: var(--fs-small)'],
    ['семья по имени', "font-family: 'Onest', sans-serif"],
    ['семья через --serif', 'font-family: var(--serif)'],
    ['семья через --font-sans', 'font-family: var(--font-sans)'],
    ['шортхенд мимо роли', 'font: 400 1rem/1.5 var(--sans)'],
    ['роль в font-size невалидна', 'font-size: var(--type-row)'],
    ['роли с таким именем нет', 'font: var(--type-huge)'],
    ['своя роль', '--type-huge: 400 5rem serif'],
    ['переопределение роли', '--type-row: 400 5rem serif'],
  ])('css: %s — красный с селектором', (_n, decl) => {
    const res = run(`.x-row { ${decl}; }`);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('.x-row');
  });

  // Роли-исключения гейт пускает только по адресам из exceptions Книги стиля.
  const BOOK = 'shared/src/theme/style-book.json';
  type Book = {
    textRoles: { token: string; exception?: string }[];
    exceptions: {
      code: string;
      places: { file: string; selector: string }[];
    }[];
  };
  const book = JSON.parse(
    readFileSync(join(process.cwd(), BOOK), 'utf8'),
  ) as Book;
  const exceptional = book.textRoles.filter((r) => r.exception);
  /** Книга, где каждое исключение названо в `.badge` из a.css и c.tsx. */
  const named = JSON.stringify({
    ...book,
    exceptions: book.exceptions.map((e) => ({
      ...e,
      places: [
        { file: 'webapp/src/a.css', selector: '.badge' },
        { file: 'webapp/src/c.tsx', selector: 'badge' },
      ],
    })),
  });
  const withBook = (css: string, tsx = '', json = named) =>
    run(css, tsx, {}, { [BOOK]: json });

  it('css: шесть ролей Книги разрешены везде', () => {
    const css = book.textRoles
      .filter((r) => !r.exception)
      .map((r, i) => `.x${i} { font: var(${r.token}); }`)
      .join('\n');
    expect(run(css).stderr).toBe('');
  });

  it.each(exceptional.map((r) => r.token))(
    'type-roles-book.mjs: исключение %s в названном месте зелёное, в соседнем красное',
    (token) => {
      const font = `font: var(${token})`;
      expect(withBook(`.badge { ${font}; }`).status).toBe(0);
      expect(withBook(`.badge-x { ${font}; }`).status).toBe(1);
      expect(withBook(`.x { ${font}; }`).status).toBe(1);
      const tsx = `const badge = { font: 'var(${token})' };`;
      expect(withBook('', tsx).status).toBe(0);
      expect(withBook('', tsx.replace('badge', 'other')).status).toBe(1);
    },
  );

  it('с настоящей Книгой токен-исключение в экране красный', () => {
    const json = JSON.stringify(book);
    expect(
      withBook('.badge { font: var(--type-mini); }', '', json).status,
    ).toBe(1);
  });

  it('css: исключение Книги в font-size всё равно красное', () => {
    expect(withBook('.badge { font-size: var(--type-mini); }').status).toBe(1);
  });

  it('css: правило внутри @media тоже считается', () => {
    const res = run('@media (max-width: 700px) { .x { font-size: 12px; } }');
    expect(res.status).toBe(1);
  });

  it.each([
    ['роль', '.x { font: var(--type-row); }'],
    ['наследование', '.x { font: inherit; font-family: inherit; }'],
    ['вес и интерлиньяж', '.x { font-weight: 600; line-height: 1.2; }'],
    ['объявление токенов', ':root { --fs-small: 0.875rem; --sans: Onest; }'],
    ['@font-face', "@font-face { font-family: 'Onest'; src: url(a.woff2); }"],
    ['комментарий', '/* .x { font-size: 12px; } */'],
  ])('контроль css: %s — не считается', (_n, css) => {
    expect(run(css).status).toBe(0);
  });

  it.each([
    ['fontSize числом', '<p style={{ fontSize: 13 }}>x</p>'],
    ['fontSize строкой', "const s = { fontSize: '0.875rem', margin: 0 };"],
    ['fontFamily', "<p style={{ fontFamily: 'var(--serif)' }}>x</p>"],
    ['font', "<p style={{ font: '600 13px Onest' }}>x</p>"],
    ['переменная', '<p style={{ fontSize: fs }}>x</p>'],
    [
      'роли с таким именем нет',
      "<p style={{ font: 'var(--type-huge)' }}>x</p>",
    ],
    ['переопределение роли', "<p style={{ '--type-row': big }}>x</p>"],
    ['роль через setProperty', "el.style.setProperty('--type-row', big);"],
    ['одна ветка мимо', "<p style={{ font: a ? 'inherit' : big }}>x</p>"],
    [
      'перенесённая ветка мимо',
      "const s = {\n  font: a\n    ? 'inherit'\n    : big,\n};",
    ],
  ])('tsx: %s — красный с файлом', (_n, tsx) => {
    const res = run('', tsx);
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('webapp/src/c.tsx');
  });

  it.each([
    ['роль', "<p style={{ font: 'var(--type-text)' }}>x</p>"],
    [
      'перенесённый тернарник ролей (gate-read-value.mjs)',
      "const s = {\n  font: a\n    ? 'var(--type-row)'\n    : 'var(--type-text)',\n};",
    ],
    [
      'две роли по условию',
      "<p style={{ font: a ? 'var(--type-row)' : 'var(--type-text)' }}>x</p>",
    ],
    ['наследование', "<button style={{ fontFamily: 'inherit' }}>x</button>"],
    ['тип пропа', 'interface P { fontSize: number; font?: string }'],
    ['комментарий', '// style={{ fontSize: 12 }}'],
  ])('контроль tsx: %s — не считается', (_n, tsx) => {
    expect(run('', tsx).status).toBe(0);
  });

  describe('исключения', () => {
    // Сам список scripts/type-roles-rules.mjs: оба исхода.
    it.each([
      ['shared/src/theme/type.css', true],
      ['webapp/src/styles/plaque-form.css', true],
      ['shared/src/theme/tokens.css', false],
      ['webapp/src/styles/cabinet.css', false],
      ['webapp/src/components/plaqueRows.tsx', false],
    ])('EXCLUDED: %s — вне гейта: %s', (file, out) => {
      const list = loadRegexList('type-roles-rules.mjs', 'EXCLUDED');
      expect(list.some((r) => new RegExp(r.source, r.flags).test(file))).toBe(
        out,
      );
    });

    const own = '.p { font-family: Manrope; font-size: 18px; }\n';

    it.each([
      ['визитка kotlarewski.gr', 'webapp/src/styles/plaque-form.css', own],
      ['файл самих ролей', 'shared/src/theme/type.css', own],
      // Canvas и PDF: CSS-переменных там нет, рисуют из .ts.
      ['canvas в .ts', 'shared/src/share/card.ts', "ctx.font = '14px a';\n"],
      ['тест-файл', 'webapp/src/c.test.tsx', 'const s = { fontSize: 1 };\n'],
    ])('%s — не считается', (_n, path, content) => {
      expect(run('', '', {}, { [path]: content }).status).toBe(0);
    });

    it('контроль: справочник не исключён', () => {
      const res = run('', '', {}, { 'webapp/src/styles/guide.css': own });
      expect(res.status).toBe(1);
    });
  });

  it('долг в бейслайне — зелёный; рост — красный', () => {
    const one = '.x { font-size: 12px; }';
    expect(run(one, '', { 'webapp/src/a.css': 1 }).status).toBe(0);
    const two = `${one}\n.y { font-size: 13px; }`;
    expect(run(two, '', { 'webapp/src/a.css': 1 }).status).toBe(1);
  });

  it('--update записывает счётчики по файлам', () => {
    const res = runGate(
      GATE,
      files('.x { font-size: 12px; font-family: a; }'),
      { args: ['--update'], keepTmp: true },
    );
    const written = readFileSync(
      join(res.tmp, 'scripts/type-roles-baseline.json'),
      'utf8',
    );
    cleanupTmp(res.tmp);
    expect(JSON.parse(written)).toEqual({ 'webapp/src/a.css': 2 });
  });
});
