// «Расхождение авторов» — одна запись (guide/divergences.ts): записи ссылаются на неё полем
// divergenceIds, а спор прозой («Два взгляда», «книги расходятся») в текстах записей не пишут.
import { describe, expect, it } from 'vitest';
import {
  buildConcernGuides,
  buildDivergences,
  buildModeGuides,
  buildPhaseGuides,
  buildSchemaGuides,
  buildTechniqueGuides,
  practiceNotes,
} from '../guide/index';
import type { Tr } from '../guide/types';
import { recordText } from './mentions';
import { recordsOfDivergence } from './divergenceLinks';

const tr: Tr = (t) => t;
const divergences = buildDivergences(tr);
const ids = new Set(divergences.map((d) => d.id));

type Rec = { key: string; ids: string[]; text: string };
const rec = <T extends object>(
  kind: string,
  all: T[],
  idOf: (r: T) => string,
): Rec[] =>
  all.map((r) => ({
    key: `${kind}:${idOf(r)}`,
    ids: (r as { divergenceIds?: string[] }).divergenceIds ?? [],
    text: recordText(r),
  }));

const records: Rec[] = [
  ...rec('mode', buildModeGuides(tr), (g) => g.modeId),
  ...rec('technique', buildTechniqueGuides(tr), (g) => g.id),
  ...rec('note', practiceNotes(tr), (g) => g.id),
  ...rec('schema', buildSchemaGuides(tr), (g) => g.schemaId),
  ...rec('concern', buildConcernGuides(tr), (g) => g.id),
  ...rec('phase', buildPhaseGuides(tr), (g) => g.id),
];

/** Обороты, которыми спор авторов пишут прозой вместо записи расхождения. */
const PROSE_DIVERGENCE =
  /Противоречие источников|Где книги расходятся|(?:Два|Оба) взгляда|[Аа]вторы расходятся|(?:[Кк]ниги|[Ии]сточники|[Вв]згляды|[Мм]нения|[Пп]озиции|[Пп]одходы|[Шш]колы|[Аа]вторы)[^.\n]{0,40}расходятся|расходятся[^.\n]{0,30}(?:книги|авторы|взгляды|источники)|Книги не сведены/;

// Потолок убывает: перенёс спор в запись — опусти число (остальное — docs/BACKLOG.md).
const PROSE_CEILING = 27;

const noCites = (s: string) => s.replace(/\s*\[[^[\]]+\]/g, '');

describe('расхождения авторов', () => {
  it('у каждого ≥2 позиции, уникальный id и короткие абзацы', () => {
    expect(ids.size).toBe(divergences.length);
    for (const d of divergences) {
      expect(d.positions.length, d.id).toBeGreaterThanOrEqual(2);
      const parts = [
        d.question,
        d.practice ?? '',
        ...d.positions.map((p) => p.stance),
      ];
      for (const p of parts)
        expect(noCites(p).length, d.id).toBeLessThanOrEqual(300);
    }
  });

  it('каждый id в divergenceIds существует', () => {
    const bad = records.flatMap((r) =>
      r.ids.filter((i) => !ids.has(i)).map((i) => `${r.key}→${i}`),
    );
    expect(bad).toEqual([]);
  });

  it('на каждое расхождение ссылается хотя бы одна запись', () => {
    for (const d of divergences)
      expect(recordsOfDivergence(d.id), d.id).not.toEqual([]);
  });

  it('текст по теме спора есть только у записей, которые на него ссылаются', () => {
    const loose = divergences.flatMap((d) =>
      records
        .filter((r) => d.marker.test(r.text) && !r.ids.includes(d.id))
        .map((r) => `${r.key}→${d.id}`),
    );
    expect(loose).toEqual([]);
  });

  it('спор прозой в записях не растёт', () => {
    const prose = records.flatMap((r) =>
      r.text
        .split(/(?<=[.!?»\]])\s+/)
        .filter((s) => PROSE_DIVERGENCE.test(s))
        .map((s) => `${r.key}: ${s.slice(0, 50)}`),
    );
    expect(prose.length, prose.join('\n')).toBeLessThanOrEqual(PROSE_CEILING);
  });

  it('красный и контрольный образцы оборота', () => {
    expect(
      PROSE_DIVERGENCE.test('Противоречие источников: Арнтц против Симпсон.'),
    ).toBe(true);
    expect(PROSE_DIVERGENCE.test('Книги расходятся в одном вопросе.')).toBe(
      true,
    );
    expect(
      PROSE_DIVERGENCE.test('Ответы расходятся с выводом терапевта.'),
    ).toBe(false);
  });
});
