import { buildEatingDisordersWithSimpsonV } from './eatingSimpsonVWrap';
import { EATING_SIMPSON_G as G } from './eatingSimpsonG';
import type { ConcernGuideBuilder } from './types';

const cat = <T>(a: T[] | undefined, b: T[] | undefined): T[] | undefined =>
  a || b ? [...(a ?? []), ...(b ?? [])] : undefined;

/** РПП: досбор хвоста гл. 7 и гл. 8 Симпсон поверх гл. 1–7; файлы статьи не растут. */
export const buildEatingDisordersWithSimpsonG: ConcernGuideBuilder = (tr) => {
  const g = buildEatingDisordersWithSimpsonV(tr);
  const have = g.techniques ?? [];
  return {
    ...g,
    evidence: cat(g.evidence, G.evidence),
    more: cat(g.more, G.more),
    voice: [
      ...(g.voice ?? []),
      tr(
        'Давай спросим этот голос, откуда он взялся и чего боится, если замолчит. Сначала разберёмся, какая часть говорит.',
        'Давайте спросим этот голос, откуда он взялся и чего боится, если замолчит. Сначала разберёмся, какая часть говорит.',
      ),
    ],
    techniques: [
      ...have,
      ...(['positive_schema_building', 'schema_dialogue'] as const).filter(
        (t) => !have.includes(t),
      ),
    ],
    sources: g.sources.replace(
      'гл. 1, 2, 3, 4, 5, 6, 7]',
      'гл. 1, 2, 3, 4, 5, 6, 7, 8]',
    ),
  };
};
