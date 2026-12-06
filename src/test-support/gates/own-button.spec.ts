// Тест гейта check-own-button.mjs: CSS-правило с btn|cta|submit в селекторе, задающее
// фон и скругление вне .ds-btn…, не растёт; инлайн-половина — own-button-inline.mjs.
// Оба исхода и контрольные образцы.
import { runGate } from './gate-sandbox';
import { importExport } from './pattern-loader';

const GATE = 'check-own-button.mjs';
const run = (css: string, baseline: Record<string, number> = {}, tsx = '') =>
  runGate(GATE, {
    'webapp/src/a.css': css + '\n',
    'webapp/src/c.tsx': tsx + '\n',
    'shared/src/b.css': '.k { color: red; }\n',
    'scripts/own-button-baseline.json': JSON.stringify(baseline),
  });

describe('check-own-button.mjs', () => {
  it('своя кнопка: фон + скругление в .x-submit — красный с селектором', () => {
    const res = run(
      '.x-submit { background: var(--accent); border-radius: 26px; }',
    );
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('.x-submit');
  });

  it('background-color и список селекторов тоже считаются', () => {
    const res = run(
      '.a, .b-cta:hover { background-color: red; border-radius: 4px; }',
    );
    expect(res.status).toBe(1);
  });

  it.each([
    [
      'модификатор примитива',
      '.ds-btn.x-btn { background: var(--surface); border-radius: 8px; }',
    ],
    ['только раскладка', '.x-btn { display: flex; width: 100%; }'],
    ['фон без скругления', '.x-btn { background: var(--surface); }'],
    [
      'не кнопка',
      '.x-card { background: var(--surface); border-radius: 8px; }',
    ],
  ])('контроль: %s — не считается', (_n, css) => {
    expect(run(css).status).toBe(0);
  });

  it('файл в бейслайне со своим числом — зелёный; рост — красный', () => {
    const one = '.x-btn { background: red; border-radius: 4px; }';
    expect(run(one, { 'webapp/src/a.css': 1 }).status).toBe(0);
    const two = `${one}\n.y-cta { background: red; border-radius: 4px; }`;
    expect(run(two, { 'webapp/src/a.css': 1 }).status).toBe(1);
  });

  describe('инлайн-стиль у <button> в .tsx', () => {
    const own = `<button type="button" onClick={() => go()}
      style={{ minHeight: 44, borderRadius: 'var(--r-10)', background: 'transparent' }}>Да</button>`;

    it('фон + скругление в style={{…}} — красный с файлом', () => {
      const res = run('', {}, own);
      expect(res.status).toBe(1);
      expect(res.stderr).toContain('webapp/src/c.tsx');
    });

    it.each([
      [
        'примитив',
        '<button className="ds-btn" onClick={() => go()}>Да</button>',
      ],
      [
        'фон без скругления',
        `<button style={{ background: 'none', border: 'none' }}>Да</button>`,
      ],
      [
        'скругление не у кнопки',
        `<div style={{ background: 'red', borderRadius: 4 }}><button>Да</button></div>`,
      ],
      ['стиль константой', '<button style={retry}>Да</button>'],
    ])('контроль: %s — не считается', (_n, tsx) => {
      expect(run('', {}, tsx).status).toBe(0);
    });

    it('в бейслайне — зелёный; тест-файл не сканируется', () => {
      expect(run('', { 'webapp/src/c.tsx': 1 }, own).status).toBe(0);
      const res = runGate(GATE, {
        'webapp/src/c.test.tsx': own + '\n',
        'shared/src/b.css': '.k { color: red; }\n',
        'scripts/own-button-baseline.json': '{}',
      });
      expect(res.status).toBe(0);
    });
  });

  it('own-button-inline.mjs: строка — у `<button`, `>` в стрелке внутри {…} тег не обрывает', () => {
    const src = `<p>x</p>\n<button onClick={() => a > b}\n  style={{ background: 'red', borderRadius: 4 }}>Да</button>`;
    const hits = JSON.parse(
      importExport(
        'own-button-inline.mjs',
        'findInlineOwnButtons',
        `(fn) => fn(${JSON.stringify(src)})`,
      ),
    ) as { line: number }[];
    expect(hits.map((h) => h.line)).toEqual([2]);
  });
});
