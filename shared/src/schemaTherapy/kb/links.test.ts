// Связи справочника (.claude/rules/knowledge-base.md, разделы 2 и 4): каждое ребро ведёт в
// существующий id; режим без схемы и техника без раздела — только строкой в kb/gaps.ts.
import { describe, expect, it } from 'vitest';
import { danglingEdges, gapProblems, KB_KIND_LABEL } from './check';
import {
  MODES_WITHOUT_SCHEMA,
  PROPOSED_MODES_WITHOUT_LINKS,
  TECHNIQUES_WITHOUT_SECTION,
} from './gaps';
import { PROPOSED_MODES } from '../content/modeProposed';
import { concernsOfMode, concernsOfSchema } from './concernLinks';
import { KB_LINKS, schemasOfMode, usagesOfTechnique } from './links';
import { kbIds } from './tables';
import {
  buildConcernGuides,
  buildModeGuides,
  buildPhaseGuides,
  buildProposedSchemaGuides,
  buildSchemaGuides,
} from '../guide/index';
import type { TechniqueId, Tr } from '../guide/types';

describe('запросы: двусторонняя связь режима и схемы со статьёй (№4)', () => {
  const concerns = buildConcernGuides((t) => t);

  it('каждый режим и схема статьи видят её в своих «Запросах»', () => {
    for (const c of concerns) {
      for (const m of c.modeIds ?? [])
        expect(concernsOfMode(m)).toContain(c.id);
      for (const s of c.schemaIds ?? [])
        expect(concernsOfSchema(s)).toContain(c.id);
    }
  });

  it('«Запросы» режима и схемы не содержат статьи, которая их не называет', () => {
    for (const m of buildModeGuides((t) => t)) {
      for (const id of concernsOfMode(m.modeId)) {
        expect(concerns.find((c) => c.id === id)?.modeIds).toContain(m.modeId);
      }
    }
    for (const s of buildSchemaGuides((t) => t)) {
      for (const id of concernsOfSchema(s.schemaId)) {
        expect(concerns.find((c) => c.id === id)?.schemaIds).toContain(
          s.schemaId,
        );
      }
    }
  });
});

describe('рёбра справочника (kb/links.ts)', () => {
  it.each(KB_LINKS.map((l) => [`${l.from}.${l.field} → ${l.to}`, l]))(
    '%s ведёт в существующий id',
    (_, l) => {
      // Неофициальные режимы (вне ALL_MODES) — законная цель связи из схемы и запроса.
      const targets =
        l.to === 'mode'
          ? [...kbIds('mode'), ...PROPOSED_MODES.map((m) => m.id)]
          : kbIds(l.to);
      const bad = danglingEdges(l.pairs(), targets).map(
        ([src, dst]) =>
          `${l.from} ${src}: в поле ${l.field} нет ${KB_KIND_LABEL[l.to]} ${dst} — исправь id`,
      );
      expect(bad).toEqual([]);
    },
  );

  it('обратная сторона считается из поля, а не пишется руками', () => {
    const [schemaId, modeId] = KB_LINKS[0].pairs()[0];
    expect(schemasOfMode(modeId)).toContain(schemaId);
    const [src, tech] = KB_LINKS.find(
      (l) => l.from === 'mode' && l.to === 'technique',
    )!.pairs()[0];
    expect(usagesOfTechnique(tech)).toContainEqual({ kind: 'mode', id: src });
  });
});

describe('два уровня техник: главные и «Ещё техники»', () => {
  const tr: Tr = (t) => t;
  const sections: [string, TechniqueId[], TechniqueId[]][] = [
    ...buildModeGuides(tr).map(
      (g) =>
        [g.modeId, g.techniques, g.moreTechniques ?? []] as [
          string,
          TechniqueId[],
          TechniqueId[],
        ],
    ),
    ...buildSchemaGuides(tr).map(
      (g) =>
        [g.schemaId, g.techniques, g.moreTechniques ?? []] as [
          string,
          TechniqueId[],
          TechniqueId[],
        ],
    ),
  ];

  it('«Ещё техники» без повторов внутри и с главными', () => {
    const bad = sections.flatMap(([id, main, more]) =>
      more
        .filter((t, i) => main.includes(t) || more.indexOf(t) !== i)
        .map((t) => `${id}: ${t}`),
    );
    expect(
      bad,
      'техника стоит в разделе дважды — оставь её на одном уровне',
    ).toEqual([]);
  });

  it('техника из «Ещё техник» видна в «Связано»', () => {
    const [id, , more] = sections.find(([, , m]) => m.length > 0)!;
    expect(usagesOfTechnique(more[0]).map((u) => u.id)).toContain(id);
  });
});

describe('известные дыры (kb/gaps.ts) только убывают', () => {
  it('режим без схемы — только из MODES_WITHOUT_SCHEMA', () => {
    const ids = kbIds('mode');
    const holes = ids.filter((id) => schemasOfMode(id).length === 0);
    const r = gapProblems(holes, Object.keys(MODES_WITHOUT_SCHEMA), ids);
    expect(
      r.unlisted,
      'добавь режим в modeIds схемы по книге (или строку theory в kb/gaps.ts)',
    ).toEqual([]);
    expect(
      r.stale,
      'у режима уже есть схема — удали строку из kb/gaps.ts',
    ).toEqual([]);
    expect(r.unknown, 'такого режима нет — удали строку из kb/gaps.ts').toEqual(
      [],
    );
  });

  it('техника без раздела — только из TECHNIQUES_WITHOUT_SECTION', () => {
    const ids = kbIds('technique');
    const holes = ids.filter((id) => usagesOfTechnique(id).length === 0);
    const r = gapProblems(holes, Object.keys(TECHNIQUES_WITHOUT_SECTION), ids);
    expect(
      r.unlisted,
      'добавь технику в techniques режима, схемы или запроса по книге',
    ).toEqual([]);
    expect(
      r.stale,
      'технику уже зовёт раздел — удали строку из kb/gaps.ts',
    ).toEqual([]);
    expect(r.unknown, 'такой техники нет — удали строку из kb/gaps.ts').toEqual(
      [],
    );
  });

  it('неофициальный режим без схемы и запроса — только из PROPOSED_MODES_WITHOUT_LINKS', () => {
    const ids = PROPOSED_MODES.map((m) => m.id);
    const fromProposedSchemas = new Set(
      buildProposedSchemaGuides((t) => t).flatMap((g) => g.modeIds),
    );
    const holes = ids.filter(
      (id) =>
        schemasOfMode(id).length === 0 &&
        !fromProposedSchemas.has(id) &&
        concernsOfMode(id).length === 0,
    );
    const r = gapProblems(
      holes,
      Object.keys(PROPOSED_MODES_WITHOUT_LINKS),
      ids,
    );
    expect(
      r.unlisted,
      'свяжи режим со схемой (content/modeProposedSchemas.ts) или запросом по источнику, иначе строка в kb/gaps.ts',
    ).toEqual([]);
    expect(
      r.stale,
      'у режима уже есть связь — удали строку из kb/gaps.ts',
    ).toEqual([]);
    expect(r.unknown, 'такого режима нет — удали строку из kb/gaps.ts').toEqual(
      [],
    );
  });

  it('у каждой строки есть причина', () => {
    const all = [
      ...Object.values(MODES_WITHOUT_SCHEMA),
      ...Object.values(PROPOSED_MODES_WITHOUT_LINKS),
      ...Object.values(TECHNIQUES_WITHOUT_SECTION),
    ];
    expect(all.filter((g) => g.why.trim().length < 20)).toEqual([]);
  });
});

describe('техника достижима из подсказок (E-5)', () => {
  it('каждую технику зовёт режим, схема, запрос или фаза пути', () => {
    const phaseTechniques = buildPhaseGuides((t) => t).flatMap(
      (p) => p.techniques ?? [],
    );
    const lost = kbIds('technique').filter(
      (id) =>
        usagesOfTechnique(id).length === 0 &&
        !phaseTechniques.includes(id as TechniqueId),
    );
    expect(
      lost,
      'техника не попадёт ни в «Справочник советует», ни в план: привяжи её к разделу или фазе пути',
    ).toEqual([]);
  });
});
