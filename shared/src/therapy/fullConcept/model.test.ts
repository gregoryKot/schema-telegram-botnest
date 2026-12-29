import { describe, expect, it } from 'vitest';
import {
  FC_CHAPTERS,
  FC_MAX,
  FC_SHAPE,
  parseFullConceptPatch,
  readFullConcept,
} from './model';
import type { FullConceptDoc } from './types';

const SAMPLE: FullConceptDoc = {
  person: { age: '34', impressionNow: ['reserved'] },
  life: {
    spheres: { work: { score: 4 } },
    problems: [{ id: 'p1', text: 'сон' }],
  },
  roots: { needs: { safety: { score: -1, schemaIds: ['mistrust_abuse'] } } },
  schemas: { main: [{ schemaId: 'defectiveness_shame', experience: 'стыд' }] },
  modes: {
    healthy: { hope: { level: 2 } },
    copings: [{ modeId: 'detached_protector' }],
  },
  cycles: { items: [{ id: 'c1', childModeIds: ['vulnerable_child'] }] },
  relation: { alliance: { score: 3 } },
  goals: { items: [{ id: 'g1', title: 'просить о помощи' }], comment: '' },
  work: { problem: 'молчит заранее', doneCognitive: 'карточка' },
  supervision: { items: [{ id: 's1', date: '2026-12-29', advice: 'пауза' }] },
};

describe('parseFullConceptPatch', () => {
  it('образец всех глав проходит без потерь', () => {
    expect(parseFullConceptPatch(SAMPLE)).toEqual({ ok: true, patch: SAMPLE });
    expect(Object.keys(SAMPLE)).toEqual(FC_CHAPTERS);
  });

  it('чужие поля и главы выбрасываются, в том числе __proto__', () => {
    const body = JSON.parse(
      '{"person":{"age":"1","x":2,"__proto__":{"a":1}},"z":{}}',
    ) as unknown;
    expect(parseFullConceptPatch(body)).toEqual({
      ok: true,
      patch: { person: { age: '1' } },
    });
  });

  it.each<[string, unknown, string]>([
    [
      'длинный текст',
      { person: { reasonNow: 'я'.repeat(3001) } },
      'patch.person.reasonNow',
    ],
    ['текст не строкой', { person: { age: 34 } }, 'patch.person.age'],
    [
      'балл вне шкалы',
      { life: { spheres: { work: { score: 7 } } } },
      'patch.life.spheres.work.score',
    ],
    [
      'дробный балл',
      { relation: { bond: { score: 1.5 } } },
      'patch.relation.bond.score',
    ],
    [
      'лишний пункт списка',
      { modes: { copings: Array(FC_MAX.copings + 1).fill({ modeId: 'a' }) } },
      'patch.modes.copings',
    ],
    ['не список', { goals: { items: {} } }, 'patch.goals.items'],
    ['глава массивом', { roots: [] }, 'patch.roots'],
    ['не объект', 'текст', 'patch'],
  ])('%s — отказ с путём поля', (_name, body, path) => {
    expect(parseFullConceptPatch(body)).toEqual({ ok: false, path });
  });

  it('самая полная глава помещается в тело запроса (256 КБ): сайт шлёт по главе', () => {
    const fill = (shape: (typeof FC_SHAPE)['person']): unknown => {
      // Списки id — короткие слаги справочника, тексты — кириллица на пределе.
      if (shape.kind === 'text')
        return shape.max === 64 ? 'x'.repeat(64) : 'я'.repeat(shape.max);
      if (shape.kind === 'int') return shape.max;
      if (shape.kind === 'list')
        return Array.from({ length: shape.max }, () => fill(shape.item));
      return Object.fromEntries(
        Object.entries(shape.fields).map(([k, f]) => [k, fill(f)]),
      );
    };
    for (const chapter of FC_CHAPTERS) {
      const body = {
        baseVersion: '2026-12-26T00:00:00.000Z',
        patch: { [chapter]: fill(FC_SHAPE[chapter]) },
      };
      expect(
        new TextEncoder().encode(JSON.stringify(body)).length,
      ).toBeLessThan(200 * 1024);
    }
  });
});

describe('readFullConcept', () => {
  it('берёт только известные главы-объекты и не перепроверяет значения', () => {
    const long = 'я'.repeat(5000);
    expect(
      readFullConcept({ person: { reasonNow: long }, life: 'x', other: {} }),
    ).toEqual({
      person: { reasonNow: long },
    });
    expect(readFullConcept(null)).toEqual({});
    expect(readFullConcept('шифр')).toEqual({});
  });
});
