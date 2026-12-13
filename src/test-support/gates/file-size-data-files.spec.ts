// Тест правила данных храповика размера (file-size-data-files.mjs, №10):
// текст справочника без логики живёт под потолком 600 вместо бейслайна, а
// файл той же зоны с логикой — под обычным храповиком. Без правила записи
// расползались по файлам-продолжениям (BACKLOG, «Справочник: файлы-продолжения»).
import { mkdirSync, readFileSync, symlinkSync } from 'fs';
import { join } from 'path';
import { cleanupTmp, REAL_SCRIPTS_DIR, runGate } from './gate-sandbox';
import { loadRegexList } from './pattern-loader';

const GATE = 'check-file-size-ratchet.mjs';
const GUIDE = 'shared/src/schemaTherapy/guide/concerns/sample.ts';

// В песочнице нет node_modules; гейт берёт typescript через createRequire.
const withTs = (tmp: string) => {
  mkdirSync(join(tmp, 'node_modules'), { recursive: true });
  symlinkSync(
    join(REAL_SCRIPTS_DIR, '..', 'node_modules', 'typescript'),
    join(tmp, 'node_modules', 'typescript'),
  );
};

/** Файл записи справочника ровно в `n` строк: строитель от формы и абзацы. */
function dataFile(n: number, extra = "  'абзац',"): string {
  const head = [
    "import type { Tr } from './types';",
    'export const buildSample = (tr: Tr) => ({',
    "  goal: tr('Заметь', 'Заметьте'),",
    '  items: [',
    extra,
  ];
  const tail = ['  ],', '});'];
  const body = Array.from(
    { length: n - head.length - tail.length },
    (_, i) => `    'Абзац ${i}: если клиент молчит — пауза? [Янг, гл. 1]',`,
  );
  return [...head, ...body, ...tail].join('\n');
}

function gate(files: Record<string, string>, args: string[] = []) {
  return runGate(
    GATE,
    { 'scripts/file-size-baseline.json': '{}', ...files },
    { git: true, setup: withTs, args },
  );
}

describe('check-file-size-ratchet.mjs — файлы данных', () => {
  it('текст справочника без логики выше 300 строк и не в бейслайне — exit 0', () => {
    const res = gate({ [GUIDE]: dataFile(450) });
    expect(res.stderr).toBe('');
    expect(res.status).toBe(0);
    expect(res.stdout).toContain('1 файлов данных до 600');
  });

  it('слова if/for и «?» внутри строк — данные, а не логика', () => {
    const extra = "  'if (x) for y; a ? b : c — текст абзаца',";
    expect(gate({ [GUIDE]: dataFile(450, extra) }).status).toBe(0);
  });

  it.each([
    ['if', '  ...(() => { if (tr) return []; return []; })(),'],
    ['тернарный оператор', "  tr ? 'а' : 'б',"],
    ['оператор ??', "  ...(MORE['x'] ?? []),"],
    ['for…of', '  ...(() => { for (const x of []) void x; return []; })(),'],
    ['колбэк в вызове', "  ...['a'].map((s) => s.trim()),"],
  ])(
    'файл зоны с логикой (%s) выше 300 — exit 1, отчёт называет строку',
    (what, extra) => {
      const res = gate({ [GUIDE]: dataFile(450, extra) });
      expect(res.status).toBe(1);
      expect(res.stderr).toContain(`${GUIDE}: 450 — стр. 5: ${what}`);
      expect(res.stderr).toContain('без логики потолок 600');
    },
  );

  it('файл данных выше потолка 600 — exit 1', () => {
    const res = gate({ [GUIDE]: dataFile(610) });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('файлы данных больше потолка 600');
    expect(res.stderr).toContain(`${GUIDE}: 610`);
  });

  it('КОНТРОЛЬ: тот же файл данных вне зоны — обычный потолок 300, exit 1', () => {
    const res = gate({
      'shared/src/schemaTherapy/kb/sample.ts': dataFile(450),
    });
    expect(res.status).toBe(1);
    expect(res.stderr).toContain('потолка 300');
  });

  it('--update не пишет файлы данных в бейслайн, файл зоны с логикой — пишет', () => {
    const logic = 'shared/src/schemaTherapy/guide/merge.ts';
    const res = runGate(
      GATE,
      {
        [GUIDE]: dataFile(40),
        [logic]: dataFile(40, "  tr ? 'а' : 'б',"),
      },
      { git: true, setup: withTs, args: ['--update'], keepTmp: true },
    );
    try {
      expect(res.status).toBe(0);
      const baseline = JSON.parse(
        readFileSync(
          join(res.tmp, 'scripts', 'file-size-baseline.json'),
          'utf8',
        ),
      ) as Record<string, number>;
      expect(baseline[logic]).toBe(40);
      expect(Object.keys(baseline)).not.toContain(GUIDE);
    } finally {
      cleanupTmp(res.tmp);
    }
  });
});

// Правило №15: у каждой зоны есть образец, а обычный код рядом остаётся
// под храповиком (контрольные образцы).
describe('EXEMPT_DATA_ZONES: образцы и контрольные образцы', () => {
  const zones = loadRegexList(
    'file-size-data-files.mjs',
    'EXEMPT_DATA_ZONES',
  ).map((p) => new RegExp(p.source, p.flags));
  const covered = (path: string) => zones.some((re) => re.test(path));

  it('у каждой зоны есть образец, который она распознаёт', () => {
    const corpus = [
      'shared/src/schemaTherapy/guide/concerns/bpd.ts',
      'shared/src/theme/techniqueSignKeysMore.ts',
      'src/therapy/session-work-technique-keys-couples.ts',
      'webapp/src/components/art/couplesTechniqueSign.ts',
    ];
    expect(zones.filter((re) => !corpus.some((p) => re.test(p)))).toEqual([]);
  });

  it('зоны не выпускают соседний код', () => {
    expect(covered('shared/src/schemaTherapy/kb/tables.ts')).toBe(false);
    expect(covered('shared/src/theme/tokens.ts')).toBe(false);
    expect(covered('src/therapy/session-work.service.ts')).toBe(false);
    expect(covered('webapp/src/components/art/TechniqueSignsScenes.tsx')).toBe(
      false,
    );
    expect(covered('webapp/src/components/art/TechniqueSignsReissAll.ts')).toBe(
      false,
    );
  });
});
