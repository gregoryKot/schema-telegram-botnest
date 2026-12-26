// Модель «Справочника» терапевта (#995, шаг 4): группы и строки — в порядке
// реестров режимов и доменов, без своего раздела строки нет, пустой группы
// нет; у группы — бумага и знак (как у клиента), у строки — знак её листа;
// поиск — по названиям во всех разделах, без учёта регистра и «ё», найденное
// лежит на листе своей группы — знак группы один раз на серию.
import { describe, it, expect } from 'vitest';
import * as guide from '../../../../shared/src/schemaTherapy/guide';
import { REFERENCE_TABS, buildReference, referenceLayout, type ReferenceTexts } from './guideReferenceModel';
import { buildReferenceBody } from './guideReferenceBody';
import { CONCERN_GROUPS } from './guideReferenceConcerns';
import { PHASES_HINT, PHASES_TITLE } from './guideReferencePhases';
import { searchReference } from './guideReferenceSearch';
import type { ConcernGuide, ModeGuide, PhaseGuide, SchemaGuide } from '../../../../shared/src/schemaTherapy/guide';
import {
  FIXTURE_GUIDE,
  FIXTURE_PRACTICE_NOTE,
  FIXTURE_SCHEMA_GUIDE,
  FIXTURE_TECHNIQUES,
} from '../../../../shared/src/therapy/conceptGraph/conceptGuide.fixture';

const tr = (ty: string) => ty;
const mode = (modeId: string): ModeGuide => ({ ...FIXTURE_GUIDE, modeId });
const schema = (schemaId: string): SchemaGuide => ({ ...FIXTURE_SCHEMA_GUIDE, schemaId });
const CONCERN: ConcernGuide = { id: 'bpd', name: 'Пограничное расстройство', goal: 'Вырастить Здорового Взрослого', essence: 'Нестабильность', sources: '' };
const PHASE: PhaseGuide = { id: 'overview', name: 'Как устроен путь', goal: 'Карта, а не расписание', essence: 'Фазы условные', sources: '' };

function texts(over: Partial<ReferenceTexts> = {}): ReferenceTexts {
  return {
    // порядок разделов в тексте не задаёт порядок строк: он — из реестров
    buildModeGuides: () => [mode('healthy_adult'), mode('angry_child'), mode('vulnerable_child')],
    buildSchemaDomainGuides: () => [
      { domainId: 'autonomy', note: '', schemas: [schema('failure')] },
      { domainId: 'rejection', note: '', schemas: [schema('mistrust'), schema('abandonment')] },
    ],
    buildTechniqueGuides: () => FIXTURE_TECHNIQUES,
    practiceNotes: () => [FIXTURE_PRACTICE_NOTE, { ...FIXTURE_PRACTICE_NOTE, id: 'свой_раздел', title: 'Свой раздел' }],
    buildConcernGuides: () => [CONCERN, { ...CONCERN, id: 'свой_запрос', name: 'Свой запрос' }],
    buildPhaseGuides: () => [PHASE, { ...PHASE, id: 'bonding', name: 'Связь' }, { ...PHASE, id: 'change', name: 'Изменение' }],
    ...over,
  };
}

describe('buildReference', () => {
  it('режимы — по группам реестра, в его порядке; группы без разделов нет', () => {
    const { modes } = buildReference(texts(), tr);
    expect(modes.map((g) => g.title)).toEqual(['Детские режимы', 'Здоровые режимы']);
    expect(modes[0].items.map((i) => i.id)).toEqual(['vulnerable_child', 'angry_child']);
    expect(modes[0].items[0]).toMatchObject({ kind: 'mode', id: 'vulnerable_child', name: 'Уязвимый Ребёнок', sign: 'child_care', hue: 28 });
    expect(modes.every((g) => g.hint)).toBe(true);
    expect(modes[0].items[1].sign).toBe('flare');
    expect(modes.map((g) => g.look)).toEqual([{ hue: 28, sign: 'child_care' }, { hue: 145, sign: 'together' }]);
  });

  it('схемы — по доменам реестра, в его порядке, с названиями из реестра', () => {
    const { schemas } = buildReference(texts(), tr);
    expect(schemas.map((g) => g.key)).toEqual(['rejection', 'autonomy']);
    expect(schemas[0].title).toBe('Нарушение связи и отвержение');
    expect(schemas[0].items.map((i) => i.id)).toEqual(['abandonment', 'mistrust']);
    expect(schemas[0].items[0].name).toBe('Покинутость / Нестабильность');
    expect(schemas.map((g) => g.look)).toEqual([{ hue: 28, sign: 'domain_rejection' }, { hue: 70, sign: 'domain_autonomy' }]);
    expect(schemas[1].items[0].sign).toBe('domain_autonomy');
  });

  it('техники и «Для терапевта» — с сутью строкой ниже и своим знаком; раздел без знака — без картинки', () => {
    const { techniques, practice } = buildReference(texts(), tr);
    expect(techniques.map((g) => g.title)).toEqual(['Эмпирические']); // пустые группы отсеяны
    expect(techniques[0].items[0]).toEqual({
      kind: 'technique', id: 'imagery_rescripting', name: 'Рескриптинг образов', sub: FIXTURE_TECHNIQUES[0].summary,
      sign: 'rescript', hue: 310, // бумага группы «Эмпирические»
    });
    expect(practice[0].items).toEqual([
      { kind: 'note', id: 'group_therapy', name: 'Групповой формат', sub: FIXTURE_PRACTICE_NOTE.summary, sign: 'cluster', hue: practice[0].look.hue },
      { kind: 'note', id: 'свой_раздел', name: 'Свой раздел', sub: FIXTURE_PRACTICE_NOTE.summary, sign: undefined, hue: practice[0].look.hue },
    ]);
        expect(techniques[0].look).toEqual({ hue: 310, sign: 'rescript' });
    expect(practice[0].look.sign).toBeDefined(); // у группы свой знак (карточка), у строк — свои
  });

  it('раздел без текстов — пустой список, а не группа без строк', () => {
    expect(buildReference(texts({ practiceNotes: () => [] }), tr).practice).toEqual([]);
    expect(buildReference(texts({ buildConcernGuides: () => [] }), tr).concerns).toEqual([]);
  });

  it('«Диагнозы и темы» — группы по типу запроса со знаком и подписью; строки с целью, своим знаком и бумагой', () => {
    const { concerns } = buildReference(texts(), tr);
    expect(concerns.map((g) => g.key)).toEqual(['personality', 'other']); // статья вне ids уходит в последнюю группу
    expect(concerns[0]).toMatchObject({ title: CONCERN_GROUPS[0].title, hint: CONCERN_GROUPS[0].hint, look: CONCERN_GROUPS[0].look });
    expect(concerns[0].items).toEqual([
      { kind: 'concern', id: 'bpd', name: 'Пограничное расстройство', sub: 'Вырастить Здорового Взрослого', sign: 'ribbon', hue: 195 },
    ]);
    expect(concerns[1].items.map((i) => i.id)).toEqual(['свой_запрос']);
  });

  it('«Путь терапии» — одна раскрытая группа с подписью «что это и зачем»: обзор без номера, фазы — по порядку с номерами', () => {
    const [group, ...rest] = buildReference(texts(), tr).path;
    expect(rest).toEqual([]);
    expect(group).toMatchObject({ title: PHASES_TITLE, hint: PHASES_HINT, look: { hue: 290 } });
    expect(group.items).toEqual([
      { kind: 'phase', id: 'overview', name: 'Как устроен путь', sub: 'Карта, а не расписание', step: undefined, sign: 'path_overview', hue: 290 },
      { kind: 'phase', id: 'bonding', name: 'Связь', sub: 'Карта, а не расписание', step: 1, hue: 290 }, // лист без своего вида — сирень без знака
      { kind: 'phase', id: 'change', name: 'Изменение', sub: 'Карта, а не расписание', step: 2, hue: 290 },
    ]);
    expect(buildReference(texts({ buildPhaseGuides: () => [] }), tr).path).toEqual([]);
  });

  it('после «Техник» идут «Потребности», «Диагнозы и темы», «Путь терапии» и «Для терапевта»', () => {
    const ids = REFERENCE_TABS.map((t) => t.id);
    expect(ids.slice(ids.indexOf('techniques'))).toEqual(['techniques', 'needs', 'concerns', 'path', 'practice']);
  });
});

describe('referenceLayout', () => {
  it('режимы, схемы, техники, запросы и «Для терапевта» — карточки групп; потребности и путь — листы сразу; поиск — строки', () => {
    for (const tab of ['modes', 'schemas', 'techniques', 'concerns', 'practice'] as const) expect(referenceLayout(tab, false)).toBe('cards');
    expect(referenceLayout('needs', false)).toBe('tiles');
    expect(referenceLayout('path', false)).toBe('tiles');
    expect(referenceLayout('modes', true)).toBe('rows');
    expect(referenceLayout('needs', true)).toBe('rows');
  });
});

describe('searchReference', () => {
  const ref = buildReference(texts(), tr);

  it('пустой запрос — ничего: экран показывает выбранный раздел', () => {
    expect(searchReference(ref, '   ')).toEqual([]);
  });

  it('совпадения из всех разделов; регистр и «ё» не важны; у техник и «Для терапевта» лист — их группа', () => {
    const found = searchReference(ref, 'РЕБЕНОК');
    expect(found.map((g) => g.title)).toEqual(['Детские режимы']);
    expect(found[0].items.map((i) => i.id)).toEqual(['vulnerable_child', 'angry_child']);
    const mixed = searchReference(ref, 'ов');
    expect(mixed.map((g) => g.title)).toEqual(['Здоровые режимы', 'Нарушение связи и отвержение', 'Эмпирические', 'Терапевт и формат']);
    expect(mixed.map((g) => g.key)).toEqual(['modes:healthy', 'schemas:rejection', 'techniques:experiential', 'practice:therapist']);
    expect(mixed.flatMap((g) => g.items.map((i) => i.name))).toEqual([
      'Здоровый Взрослый', 'Недоверие / Ожидание жестокого обращения', 'Рескриптинг образов', 'Групповой формат',
    ]);
  });

  it('серия одной группы — один лист: знак группы у подписи один раз, а не у каждой строки', () => {
    const critics = buildReference(texts({
      buildModeGuides: () => [mode('punitive_critic'), mode('demanding_critic'), mode('guilt_critic'), mode('vulnerable_child')],
    }), tr);
    const found = searchReference(critics, 'крит');
    expect(found).toHaveLength(1);
    expect(found[0].look).toEqual({ hue: 310, sign: 'looming' });
    expect(found[0].items.map((i) => i.id)).toEqual(['demanding_critic', 'punitive_critic', 'guilt_critic']);
    expect(found[0].items.every((i) => i.kind === 'mode')).toBe(true);
  });

  it('совпадения из разных групп — по листу на группу, в порядке реестра, бумага у каждой своя', () => {
    const found = searchReference(ref, 'ый');
    const modes = found.filter((g) => g.key.startsWith('modes:'));
    expect(modes.map((g) => g.key)).toEqual(['modes:child', 'modes:healthy']);
    expect(modes.map((g) => g.look.hue)).toEqual([28, 145]);
    expect(new Set(found.map((g) => g.key)).size).toBe(found.length);
  });

  it('ничего не нашлось — пустой список', () => {
    expect(searchReference(ref, 'щщщ')).toEqual([]);
  });
});

describe('копинговые режимы — три классические группы', () => {
  const coping = buildReference(texts({
    buildModeGuides: () => [
      mode('vulnerable_child'), mode('compliant_surrenderer'), mode('detached_protector'), mode('angry_protector'),
      mode('overcontroller'), mode('self_aggrandiser'), mode('punitive_critic'), mode('healthy_adult'),
    ],
  }), tr);

  it('шесть карточек: капитуляция, избегающие и гиперкомпенсаторные — отдельно, подпись словами официальной группы, свои бумага и знак', () => {
    expect(coping.modes.map((g) => [g.key, g.title])).toEqual([
      ['child', 'Детские режимы'], ['coping_surrender', 'Капитуляция'], ['coping_avoidance', 'Избегающие'],
      ['coping_overcompensation', 'Гиперкомпенсаторные'], ['critic', 'Критикующие режимы'], ['healthy', 'Здоровые режимы'],
    ]);
    expect(coping.modes.slice(1, 4).map((g) => g.hint?.split(':')[0])).toEqual([
      'копинговые режимы капитуляции', 'избегающие копинговые режимы', 'гиперкомпенсаторные копинговые режимы',
    ]);
    expect(coping.modes.slice(1, 4).map((g) => g.items.map((i) => [i.id, i.sign, i.hue === g.look.hue]))).toEqual([
      [['compliant_surrenderer', 'yield', true]],
      [['detached_protector', 'shelter', true], ['angry_protector', 'shelter', true]],
      [['self_aggrandiser', 'shield', true], ['overcontroller', 'shield', true]],
    ]);
    expect(new Set(coping.modes.map((g) => g.look.hue)).size).toBe(6);
    expect(new Set(coping.modes.map((g) => g.look.sign)).size).toBe(6);
    expect(coping.modes.map((g) => g.title).join(' ')).not.toMatch(/гиперкомпенсатор(?!н)/i);
  });

  it('поиск: найденный копинг остаётся на листе с подписью и знаком своей группы', () => {
    const found = searchReference(coping, 'защитник');
    expect(found.map((g) => [g.key, g.title, g.look.hue])).toEqual([['modes:coping_avoidance', 'Избегающие', 240]]);
    expect(found[0].items.map((i) => i.id)).toEqual(['detached_protector', 'angry_protector']);
  });
});

describe('неофициальные режимы (#2079)', () => {
  it('одна карточка после официальных: подпись, «откуда», подгруппы по группам режимов, руминация — своя; без разделов карточки нет', () => {
    const t = texts({ buildProposedModeGuides: () => [mode('over_analyzer'), mode('rebel'), mode('rejected_child')] });
    const modes = buildReference(t, tr).modes;
    const proposed = modes.filter((g) => g.sections);
    expect(proposed.map((g) => [g.key, g.title, modes.indexOf(g) === modes.length - 1])).toEqual([['proposed', 'Неофициальные режимы', true]]);
    const [card] = proposed;
    expect(card.hint && card.about && card.look.sign).toBeTruthy();
    expect(modes.filter((g) => g.look.hue === card.look.hue)).toEqual([card]);
    expect(card.sections!.flatMap((s) => s.items)).toEqual(card.items);
    expect(card.sections!.map((s) => s.title)).not.toContain('Здоровые');
    expect(card.sections!.find((s) => s.items.some((i) => i.id === 'over_analyzer'))?.title).toBe('Руминация');
    expect(card.sections!.find((s) => s.items.some((i) => i.id === 'rejected_child'))?.title).toBe('Детские');
    expect(buildReference(texts(), tr).modes.some((g) => g.key === 'proposed')).toBe(false);
    expect(buildReferenceBody(t, tr).has('mode:rebel')).toBe(true);
    expect(searchReference(buildReference(t, tr), 'Отвергнутый')[0]).toMatchObject({ key: 'modes:proposed', title: 'Неофициальные режимы' });
  });
});

describe('карточки групп на настоящих текстах', () => {
  const real = buildReference(guide, tr);

  it('у каждой группы вкладок-карточек есть название, подпись и знак', () => {
    for (const tab of ['modes', 'schemas', 'techniques', 'concerns', 'practice'] as const) {
      expect(real[tab].length, tab).toBeGreaterThan(0);
      for (const g of real[tab]) {
        expect(g.title, `${tab}:${g.key}`).toBeTruthy();
        expect(g.hint, `${tab}:${g.key} hint`).toBeTruthy();
        expect(g.look.sign, `${tab}:${g.key} sign`).toBeDefined();
      }
    }
  });
});

describe('неофициальные схемы (#2079)', () => {
  it('последняя карточка вкладки «Схемы», строки в порядке реестра; тексты — в поиске; без разделов листа нет', () => {
    const t = texts({ buildProposedSchemaGuides: () => [schema('incomprehensible_world'), schema('unfairness')] });
    const last = buildReference(t, tr).schemas.at(-1);
    expect(last).toMatchObject({ key: 'proposed', title: 'Неофициальные схемы' });
    expect(last?.hint && last.about).toBeTruthy();
    expect(last?.items.map((i) => i.id)).toEqual(['unfairness', 'incomprehensible_world']);
    expect(buildReference(texts(), tr).schemas.some((g) => g.key === 'proposed')).toBe(false);
    expect(buildReferenceBody(t, tr).has('schema:unfairness')).toBe(true);
  });
});
