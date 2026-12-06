import { describe, expect, it } from 'vitest';
import {
  OWN_TEMPLATE_ITEMS_MAX,
  ownTemplateSize,
  ownTemplateWeeks,
  parseOwnTemplateBody,
  type OwnTemplateBody,
} from './ownTemplate';

const item = { rubric: 'cognitive', text: 'Дневник', sourceAddress: null };
const body = (weeks: (number | null)[]): OwnTemplateBody => ({
  v: 1,
  phases: weeks.map((w, i) => ({ name: `Ф${i}`, weeks: w, items: [item] })),
});

describe('ownTemplate', () => {
  it('сумма недель; без срока у фазы или без фаз — null', () => {
    expect(ownTemplateWeeks(body([4, 6]))).toBe(10);
    expect(ownTemplateWeeks(body([4, null]))).toBeNull();
    expect(ownTemplateWeeks({ v: 1, phases: [] })).toBeNull();
  });

  it('размер: фазы и пункты', () => {
    expect(ownTemplateSize(body([1, 2, 3]))).toEqual({ phases: 3, items: 3 });
  });

  it('разбирает строку и объект, дополняет sourceAddress', () => {
    const b = body([4]);
    expect(parseOwnTemplateBody(JSON.stringify(b))).toEqual(b);
    const loose = {
      v: 1,
      phases: [{ name: 'А', items: [{ rubric: 'r', text: 't' }] }],
    };
    expect(parseOwnTemplateBody(loose)).toEqual({
      v: 1,
      phases: [
        {
          name: 'А',
          weeks: null,
          items: [{ rubric: 'r', text: 't', sourceAddress: null }],
        },
      ],
    });
  });

  it.each([
    ['не JSON', '{'],
    ['не та версия', { v: 2, phases: [] }],
    [
      'фаза без имени',
      { v: 1, phases: [{ name: ' ', weeks: null, items: [] }] },
    ],
    ['недель 0', { v: 1, phases: [{ name: 'А', weeks: 0, items: [] }] }],
    [
      'пункт без текста',
      {
        v: 1,
        phases: [
          { name: 'А', weeks: null, items: [{ rubric: 'r', text: '' }] },
        ],
      },
    ],
    [
      '21 фаза',
      {
        v: 1,
        phases: Array.from({ length: 21 }, () => ({
          name: 'А',
          weeks: null,
          items: [],
        })),
      },
    ],
    [
      'много пунктов',
      {
        v: 1,
        phases: [
          {
            name: 'А',
            weeks: null,
            items: Array.from(
              { length: OWN_TEMPLATE_ITEMS_MAX + 1 },
              () => item,
            ),
          },
        ],
      },
    ],
  ])('мусор: %s → null', (_n, v) => {
    expect(parseOwnTemplateBody(v)).toBeNull();
  });
});
