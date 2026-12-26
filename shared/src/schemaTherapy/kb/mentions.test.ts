// «Название в тексте — значит, и связь в поле» (.claude/rules/knowledge-base.md, раздел 2) для всех
// видов записей: режим в тексте схемы, запроса и фазы; схема в тексте режима (симметрия режим↔схема);
// техника в тексте режима, схемы, запроса и фазы. Несовпадение — связь в поле или строка в kb/gaps.ts.
import { describe, expect, it } from 'vitest';
import { ALL_MODES, ALL_SCHEMAS } from '../schemaTherapyData';
import {
  buildConcernGuides,
  buildModeGuides,
  buildPhaseGuides,
  buildSchemaGuides,
  buildTechniqueGuides,
  practiceNotes,
} from '../guide/index';
import type { Tr } from '../guide/types';
import { gapProblems } from './check';
import { MODES_WITHOUT_SCHEMA, TEXT_MENTIONS_WITHOUT_LINK } from './gaps';
import { schemasOfMode } from './links';
import {
  recordText,
  schemaSearchName,
  unlinkedMentions,
  type MentionSource,
} from './mentions';
import { SCHEMA_NAME_VARIANTS } from './schemaNameVariants.test-helpers';

const tr: Tr = (t) => t;

describe('unlinkedMentions', () => {
  const names = [{ id: 'dp', name: 'Отстранённый Защитник' }];
  const src = (linked: string[]): MentionSource[] => [
    { key: 'schema:x', text: 'Уходит в Отстранённого Защитника.', linked },
  ];

  it('название без связи — пара, со связью — пусто', () => {
    expect(unlinkedMentions(src([]), names)).toEqual(['schema:x→dp']);
    expect(unlinkedMentions(src(['dp']), names)).toEqual([]);
  });
});

describe('SCHEMA_NAME_VARIANTS', () => {
  const found = (text: string, linked: string[] = []) =>
    unlinkedMentions([{ key: 'mode:x', text, linked }], SCHEMA_NAME_VARIANTS);

  it('узнаёт другие переводы названий в косвенных падежах', () => {
    expect(found('При Эмоциональной депривированности.')).toEqual([
      'mode:x→emotional_deprivation',
    ]);
    expect(found('При Запутанности.')).toEqual(['mode:x→enmeshment']);
    expect(found('При Подавлении эмоций и подавленности эмоций.')).toEqual([
      'mode:x→emotional_inhibition|emotion_inhibition_fear',
    ]);
    expect(found('При Пунитивности.')).toEqual([
      'mode:x→punitiveness_self|punitiveness_others',
    ]);
  });

  it('вариант на пару схем закрывается любой из них', () => {
    expect(found('При Пунитивности.', ['punitiveness_others'])).toEqual([]);
    expect(found('Подавление эмоций.', ['emotion_inhibition_fear'])).toEqual(
      [],
    );
  });
});

describe('названия в текстах записей стоят и в полях связей', () => {
  // Здоровые режимы и Хищник (theory в MODES_WITHOUT_SCHEMA) — не следствие схемы: их не ищут.
  const sick = (id: string) => MODES_WITHOUT_SCHEMA[id]?.kind !== 'theory';
  const modes = ALL_MODES.filter((m) => sick(m.id));
  const schemas = [
    ...ALL_SCHEMAS.map((s) => ({ id: s.id, name: schemaSearchName(s.name) })),
    ...SCHEMA_NAME_VARIANTS,
  ];
  const techniques = buildTechniqueGuides(tr)
    .filter((t) => t.name.length >= 12)
    .map((t) => ({ id: t.id, name: t.name }));
  const modeGuides = buildModeGuides(tr);
  const schemaGuides = buildSchemaGuides(tr);
  const concerns = buildConcernGuides(tr);
  const phases = buildPhaseGuides(tr);
  const notes = practiceNotes(tr);

  const withModes: MentionSource[] = [
    ...schemaGuides.map((g) => ({
      key: `schema:${g.schemaId}`,
      text: recordText(g),
      linked: g.modeIds,
    })),
    ...concerns.map((g) => ({
      key: `concern:${g.id}`,
      text: recordText(g),
      linked: g.modeIds ?? [],
    })),
    ...phases.map((g) => ({
      key: `phase:${g.id}`,
      text: recordText(g),
      linked: g.modeIds ?? [],
    })),
    ...notes.map((n) => ({
      key: `note:${n.id}`,
      text: recordText(n),
      linked: n.modeIds ?? [],
    })),
  ];
  const withSchemas: MentionSource[] = modeGuides
    .filter((g) => sick(g.modeId))
    .map((g) => ({
      key: `mode:${g.modeId}`,
      text: recordText(g),
      linked: schemasOfMode(g.modeId),
    }));
  const noteSchemas: MentionSource[] = notes.map((n) => ({
    key: `note:${n.id}`,
    text: recordText(n),
    linked: n.schemaIds ?? [],
  }));
  const withTechniques: MentionSource[] = [
    ...modeGuides.map((g) => ({
      key: `technique:mode:${g.modeId}`,
      text: recordText(g),
      linked: [...g.techniques, ...(g.moreTechniques ?? [])],
    })),
    ...schemaGuides.map((g) => ({
      key: `technique:schema:${g.schemaId}`,
      text: recordText(g),
      linked: [...g.techniques, ...(g.moreTechniques ?? [])],
    })),
    ...concerns.map((g) => ({
      key: `technique:concern:${g.id}`,
      text: recordText(g),
      linked: g.techniques ?? [],
    })),
    ...phases.map((g) => ({
      key: `technique:phase:${g.id}`,
      text: recordText(g),
      linked: g.techniques ?? [],
    })),
    ...notes.map((n) => ({
      key: `technique:note:${n.id}`,
      text: recordText(n),
      linked: n.techniques ?? [],
    })),
  ];

  const found = [
    ...unlinkedMentions(withModes, modes),
    ...unlinkedMentions(withSchemas, schemas),
    ...unlinkedMentions(noteSchemas, schemas),
    ...unlinkedMentions(withTechniques, techniques),
  ];

  it('назван в тексте — стоит в поле (или строка в kb/gaps.ts)', () => {
    const listed = Object.keys(TEXT_MENTIONS_WITHOUT_LINK);
    const r = gapProblems(found, listed, listed);
    expect(
      r.unlisted,
      'добавь id в поле связи (режим схемы — в modeIds этой схемы), перепиши текст без названия или внеси пару в TEXT_MENTIONS_WITHOUT_LINK',
    ).toEqual([]);
    expect(
      r.stale,
      'названия в тексте больше нет или связь уже есть — удали строку из kb/gaps.ts',
    ).toEqual([]);
  });

  it('у каждой строки есть причина', () => {
    const short = Object.entries(TEXT_MENTIONS_WITHOUT_LINK).filter(
      ([, g]) => g.why.length < 20,
    );
    expect(short).toEqual([]);
  });
});
