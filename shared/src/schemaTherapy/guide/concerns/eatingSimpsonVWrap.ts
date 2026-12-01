import { buildEatingDisordersWithSimpsonB } from './eatingSimpsonBWrap';
import { EATING_SIMPSON_V as V } from './eatingSimpsonV';
import type { ConcernGuideBuilder } from './types';

const cat = <T>(a: T[] | undefined, b: T[] | undefined): T[] | undefined =>
  a || b ? [...(a ?? []), ...(b ?? [])] : undefined;

/** РПП: досбор гл. 6–7 Симпсон поверх гл. 1–5; файлы статьи не растут. */
export const buildEatingDisordersWithSimpsonV: ConcernGuideBuilder = (tr) => {
  const g = buildEatingDisordersWithSimpsonB(tr);
  const have = g.techniques ?? [];
  return {
    ...g,
    course: cat(g.course, V.course),
    relationship: cat(g.relationship, V.relationship),
    crisis: cat(g.crisis, V.crisis),
    bodyImage: cat(g.bodyImage, V.bodyImage),
    more: cat(g.more, V.more),
    techniques: [
      ...have,
      ...(['schema_attunement'] as const).filter((t) => !have.includes(t)),
    ],
    sources: g.sources.replace(
      'гл. 1, 2, 3, 4, 5]',
      'гл. 1, 2, 3, 4, 5, 6, 7]',
    ),
  };
};
