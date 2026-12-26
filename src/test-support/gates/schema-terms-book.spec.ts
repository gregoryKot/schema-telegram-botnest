// Правила check-schema-terms.mjs без якоря «схема»: книжные имена схем (Янг, Клоско),
// режим, названный «схемой», строчное имя схемы после «схема», «Карающий режим родителя».
// Каждое правило — образец и контрольный образец (правило №15 CLAUDE.md).
import { runGate } from './gate-sandbox';
import { importExport, loadRegexList } from './pattern-loader';

const OK_PREFIX = '✓ терминология схема-терапии:';

function gate(text: string) {
  return runGate('check-schema-terms.mjs', {
    'shared/src/x.ts': `export const t = '${text}';\n`,
  });
}

function expectRed(text: string, canonical: string) {
  const res = gate(text);
  expect(res.status).toBe(1);
  expect(res.stderr).toContain(canonical);
}

function expectGreen(text: string) {
  const res = gate(text);
  expect(res.status).toBe(0);
  expect(res.stdout).toContain(OK_PREFIX);
}

describe('check-schema-terms.mjs: книжные имена схем без якоря', () => {
  it.each([
    ['не путают с Отверженностью', 'Покинутость'],
    ['контратака на Неполноценность', 'Дефективность'],
    ['Химия Несостоятельности', 'Неуспешность'],
    ['Избранность с другими схемами', 'Привилегированность'],
  ])('редкое слово с заглавной «%s» — exit 1', (text, canonical) => {
    expectRed(text, canonical);
  });

  it('то же слово строчными — бытовое, exit 0', () => {
    expectGreen('чувство неполноценности и отверженности, избранность героя');
  });

  it.each([
    ['Карточка Подчинения у клиента', 'Покорность'],
    ['Неполноценность или Изгнание', 'Социальная отчуждённость'],
    ['отличать от Завышенных стандартов', 'Жёсткие стандарты'],
  ])(
    'обычное слово с заглавной посреди фразы «%s» — exit 1',
    (text, canonical) => {
      expectRed(text, canonical);
    },
  );

  it('начало фразы и цитата главы в кавычках — exit 0', () => {
    expectGreen(
      'Подчиниться — значит капитулировать. Глава «Изгнание из общества».',
    );
  });
});

describe('check-schema-terms.mjs: схема и режим не путаются', () => {
  it('«по схеме «Самовозвеличиватель — …»» и «схема Уязвимого Ребёнка» — exit 1', () => {
    expectRed('по схеме «Самовозвеличиватель — Уязвимый Ребёнок»', 'режим');
    expectRed('при чистой схеме Уязвимого Ребёнка', 'режим');
  });

  it('схема Уязвимость и цепочка режимов — exit 0', () => {
    expectGreen(
      'включается вслед за схемой Уязвимости; по цепочке режимов «Самовозвеличиватель — Уязвимый Ребёнок»',
    );
  });

  it('«Карающий режим родителя» — exit 1, «требовательный родитель» (настоящий) — exit 0', () => {
    expectRed('запускает Карающий режим родителя', 'Критик');
    expectGreen(
      'Усвоен требовательный родитель; у родителя включается Карающий Критик',
    );
  });
});

describe('check-schema-terms.mjs: имя схемы после «схема» — с заглавной', () => {
  it.each([
    'схема покинутости',
    'схемы жёстких стандартов',
    'схему недоверия',
    'схемы подавления эмоций',
  ])('«%s» — exit 1', (text) => {
    expectRed(text, 'с заглавной');
  });

  it('заглавное имя и бытовое «страх покинутости» — exit 0', () => {
    expectGreen(
      'схема Покинутости, схемы Жёстких стандартов; страх покинутости, схема-терапия зависимости',
    );
  });

  it('ALLOW гасит только дословную цитату читателя из статьи', () => {
    const allow = loadRegexList('schema-terms-rules.mjs', 'ALLOW');
    expect(allow.map((a) => a.source)).toEqual(['«у меня схема покинутости»']);
    expectGreen('готовой формулировкой «у меня схема покинутости»');
    // Контроль: та же фраза вне цитаты по-прежнему красная.
    expectRed('у меня схема покинутости', 'с заглавной');
  });
});

describe('check-schema-terms.mjs: «ограниченное родительство»', () => {
  it.each([
    'Образы ограниченного повторного родительства в группе',
    'Ограниченный репарентинг не должен',
    'нужно ограниченное репарентирование',
    'психолог — повторное родительство',
  ])('запрещённая форма «%s» — exit 1', (text) => {
    expectRed(text, 'ограниченное родительство');
  });

  it('каноническая форма и кабинетный «репарентинг» — exit 0', () => {
    expectGreen(
      'ограниченное родительство; фраза репарентинга; неограниченный репарентинг',
    );
  });
});

describe('schema-terms-book.mjs: правила входят в общий RULES', () => {
  it('каждый id из BOOK_RULES есть в RULES schema-terms-rules.mjs', () => {
    const ids = (file: string, name: string) =>
      JSON.parse(
        importExport(file, name, '(list) => list.map((r) => r.id)'),
      ) as string[];
    const book = ids('schema-terms-book.mjs', 'BOOK_RULES');
    expect(book.length).toBeGreaterThanOrEqual(9);
    const all = new Set(ids('schema-terms-rules.mjs', 'RULES'));
    for (const id of book) expect(all.has(id)).toBe(true);
    const technique = ids('schema-terms-technique.mjs', 'TECHNIQUE_RULES');
    expect(technique).toContain('limited-reparenting-name');
    for (const id of technique) expect(all.has(id)).toBe(true);
  });
});
