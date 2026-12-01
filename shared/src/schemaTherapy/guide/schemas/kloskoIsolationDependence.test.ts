import { describe, expect, it } from 'vitest';
import type { SchemaDomainGuide, SchemaGuide } from '../types';
import { entitlementKlosko } from './kloskoEntitlement';
import { withKloskoPatch } from './kloskoIsolationDependence';
import { socialIsolationKlosko } from './kloskoSocialIsolation';
import { failureKlosko } from './kloskoFailure';
import { dependenceKlosko } from './kloskoDependence';
import { standardsKlosko } from './kloskoStandards';
import { KLOSKO_REJECTION } from './kloskoRejectionMore';
import { mergeExtra, withKloskoFrameAndSchool } from './kloskoFrameSchemas';

const schema = (
  schemaId: string,
  over: Partial<SchemaGuide> = {},
): SchemaGuide => ({
  schemaId,
  goal: 'g',
  essence: 'E.',
  need: 'n',
  coping: { surrender: 's', avoidance: 'A.', overcompensation: 'O.' },
  modeIds: [],
  inSession: 'I.',
  reparenting: 'r',
  interventions: ['i0'],
  techniques: ['flashcards'],
  betweenSessions: [{ kind: 'custom', title: 't', text: 'x' }],
  sources: '[Арнц, гл. 1]',
  ...over,
});

const domain = (...schemas: SchemaGuide[]): SchemaDomainGuide => ({
  domainId: 'd',
  note: 'n',
  schemas,
});

describe('withKloskoPatch', () => {
  const [si, dep] = withKloskoPatch(
    domain(schema('social_isolation'), schema('dependence')),
  ).schemas;

  it('дописывает тексты, копинг и списки', () => {
    expect(si.essence).toBe(`E. ${socialIsolationKlosko.essence}`);
    expect(si.inSession).toBe(`I. ${socialIsolationKlosko.inSession}`);
    expect(si.coping.avoidance).toBe(`A. ${socialIsolationKlosko.avoidance}`);
    expect(si.coping.surrender).toBe('s');
    expect(si.interventions).toEqual([
      'i0',
      ...(socialIsolationKlosko.interventions ?? []),
    ]);
    expect(si.more).toEqual(socialIsolationKlosko.more);
    expect(si.betweenSessions).toHaveLength(
      1 + (socialIsolationKlosko.betweenSessions?.length ?? 0),
    );
    expect(dep.essence).toBe(`E. ${dependenceKlosko.essence}`);
  });

  it('sources получает главы из меток добавки', () => {
    expect(si.sources).toMatch(/^\[Арнц, гл\. 1\], \[Янг-Клоско, гл\. \d/);
    expect(dep.sources).toMatch(/\[Янг-Клоско, гл\. \d/);
  });

  it('moreTechniques без дублей с techniques и между собой', () => {
    expect(si.moreTechniques ?? []).not.toContain('flashcards');
    const again = withKloskoPatch(
      domain(schema('dependence', { moreTechniques: ['exposure'] })),
    ).schemas[0];
    expect(again.moreTechniques).toEqual(['exposure']);
  });

  it('приёмов на плашке не больше шести, остальные уходят в «Подробнее»', () => {
    const f = withKloskoPatch(
      domain(schema('failure', { interventions: ['a', 'b', 'c', 'd', 'e'] })),
    ).schemas[0];
    expect(f.interventions).toHaveLength(6);
    expect(f.more).toEqual(
      expect.arrayContaining(failureKlosko.interventions!.slice(1)),
    );
  });

  it('заданий «Между сессиями» не больше четырёх, хвост уходит в «Подробнее»', () => {
    const bs = [1, 2, 3, 4].map((n) => ({
      kind: 'custom' as const,
      title: `t${n}`,
      text: `x${n}`,
    }));
    const f = withKloskoPatch(
      domain(schema('failure', { betweenSessions: bs })),
    ).schemas[0];
    expect(f.betweenSessions).toHaveLength(4);
    const dropped = failureKlosko.betweenSessions!.map((b) =>
      b.kind === 'custom' ? `${b.title}. ${b.text}` : b.title,
    );
    expect(f.more).toEqual(expect.arrayContaining(dropped));
  });

  it('патчи гл. 13–14 применяются к failure, subjugation, self_sacrifice', () => {
    for (const id of ['failure', 'subjugation', 'self_sacrifice']) {
      const built = withKloskoPatch(domain(schema(id))).schemas[0];
      expect(built.sources, id).toMatch(/Янг-Клоско, гл\. 1[34]/);
    }
  });

  it('жёсткие стандарты: добавка гл. 15 дописывается к схеме', () => {
    const [st] = withKloskoPatch(
      domain(schema('unrelenting_standards')),
    ).schemas;
    expect(st.essence).toBe(`E. ${standardsKlosko.essence}`);
    expect(st.more).toEqual(standardsKlosko.more);
    expect(st.coping.avoidance).toBe(`A. ${standardsKlosko.avoidance}`);
    expect(st.sources).toMatch(/\[Янг-Клоско, гл\. 15\]/);
  });

  it('схема без патча не меняется', () => {
    const plain = schema('mistrust');
    expect(withKloskoPatch(domain(plain)).schemas[0]).toEqual(plain);
  });
});

describe('mergeExtra', () => {
  it('оба пусты — undefined; один — его список; оба — склейка', () => {
    expect(mergeExtra(undefined, undefined)).toBeUndefined();
    expect(mergeExtra(['a'], undefined)).toEqual(['a']);
    expect(mergeExtra(undefined, ['b'])).toEqual(['b']);
    expect(mergeExtra(['a'], ['b'])).toEqual(['a', 'b']);
  });
});

describe('KLOSKO_REJECTION → собранная схема', () => {
  it('пункты из таблицы попадают в more', () => {
    for (const [id, items] of Object.entries(KLOSKO_REJECTION)) {
      const built = withKloskoFrameAndSchool(domain(schema(id))).schemas[0];
      expect(built.more).toEqual(expect.arrayContaining(items));
    }
  });
});

describe('Привилегированность по Клоско', () => {
  const [ent] = withKloskoPatch(domain(schema('entitlement'))).schemas;

  it('патч подключён к схеме entitlement', () => {
    expect(ent.essence).toBe(`E. ${entitlementKlosko.essence}`);
    expect(ent.more).toEqual(entitlementKlosko.more);
    expect(ent.sources).toMatch(/\[Янг-Клоско, гл\. 16\]/);
  });

  it('копинг получает добавку, а метки книги там не стоит', () => {
    expect(ent.coping.avoidance).toBe(`A. ${entitlementKlosko.avoidance}`);
    expect(entitlementKlosko.avoidance).not.toMatch(/\[Янг/);
    expect(entitlementKlosko.overcompensation).not.toMatch(/\[Янг/);
  });
});
