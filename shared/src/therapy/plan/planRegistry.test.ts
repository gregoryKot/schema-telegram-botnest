// Сверка реестра «В план» с настоящими записями справочника: каждое поле каждой записи классифицировано.
import { describe, it, expect } from 'vitest';
import {
  GUIDE_ARTICLE_KINDS,
  PRACTICE_GROUPS,
  buildConcernGuides,
  buildModeGuides,
  buildPhaseGuides,
  buildProposedModeGuides,
  buildProposedSchemaGuides,
  buildSchemaGuides,
  buildTechniqueGuides,
  needGuides,
  practiceNotes,
  type GuideArticleKind,
} from '../../schemaTherapy/guide';
import { PLAN_RUBRICS } from './planItem';
import {
  PLAN_REGISTRY,
  PRACTICE_GROUP_SKIP,
  planFieldRule,
  planFields,
} from './planRegistry';

const tr = (ty: string) => ty;
const RECORDS: Record<GuideArticleKind, () => readonly object[]> = {
  // Неофициальные режимы и схемы — те же листы и кнопки «В план», сверяются вместе с официальными.
  mode: () => [...buildModeGuides(tr), ...buildProposedModeGuides(tr)],
  schema: () => [...buildSchemaGuides(tr), ...buildProposedSchemaGuides(tr)],
  technique: () => buildTechniqueGuides(tr),
  concern: () => buildConcernGuides(tr),
  need: () => needGuides(),
  phase: () => buildPhaseGuides(tr),
  note: () => practiceNotes(tr),
};

/** Поля записей вида, которых нет в реестре. */
const unclassified = (kind: GuideArticleKind, records: readonly object[]) => [
  ...new Set(
    records
      .flatMap((r) => Object.keys(r))
      .filter((f) => !planFieldRule(kind, f)),
  ),
];

describe('реестр «В план»', () => {
  it.each(GUIDE_ARTICLE_KINDS)(
    '%s: каждое поле каждой записи классифицировано',
    (kind) => {
      const records = RECORDS[kind]();
      expect(records.length).toBeGreaterThan(0);
      expect(unclassified(kind, records)).toEqual([]);
    },
  );

  it('неофициальные режимы и схемы в сверке', () => {
    expect(buildProposedModeGuides(tr).length).toBeGreaterThan(0);
    expect(RECORDS.mode().length).toBe(
      buildModeGuides(tr).length + buildProposedModeGuides(tr).length,
    );
    expect(RECORDS.schema().length).toBe(
      buildSchemaGuides(tr).length + buildProposedSchemaGuides(tr).length,
    );
  });

  it('контрольный образец: запись с новым полем краснит сверку', () => {
    const [first] = RECORDS.concern();
    expect(unclassified('concern', [{ ...first, relapsePlan: ['…'] }])).toEqual(
      ['relapsePlan'],
    );
  });

  it('правило — рубрика из списка плана, выбор или причина отказа', () => {
    for (const kind of GUIDE_ARTICLE_KINDS)
      for (const [field, rule] of Object.entries(PLAN_REGISTRY[kind])) {
        if ('rubric' in rule)
          expect(PLAN_RUBRICS, `${kind}.${field}`).toContain(rule.rubric);
        else if ('skip' in rule)
          expect(rule.skip.trim(), `${kind}.${field}`).not.toBe('');
        else expect(rule.pick).toBe(true);
      }
  });

  it('у каждого вида есть поле с «В план»', () => {
    for (const kind of GUIDE_ARTICLE_KINDS)
      expect(planFields(kind), kind).not.toEqual([]);
    expect(planFields('concern')).toEqual([
      'inSession',
      'course',
      'crisis',
      'relationship',
      'psychoeducation',
      'techniques',
    ]);
    expect(planFieldRule('concern', 'crisis')).toEqual({ rubric: 'safety' });
  });

  it('режим и схема раскладывают общие разделы одинаково — кнопки у них общие (GuideTabbedSheet)', () => {
    for (const f of ['techniques', 'betweenSessions'])
      expect(planFieldRule('mode', f)).toEqual(planFieldRule('schema', f));
  });

  it('«Для терапевта»: каждая группа классифицирована, «терапевт» — без кнопки', () => {
    expect(Object.keys(PRACTICE_GROUP_SKIP).sort()).toEqual(
      PRACTICE_GROUPS.map((g) => g.id).sort(),
    );
    expect(planFieldRule('note', 'points', 'start')).toEqual({ pick: true });
    expect(planFieldRule('note', 'points', 'therapist')).toHaveProperty('skip');
    expect(planFieldRule('mode', 'нет такого')).toBeUndefined();
  });
});
