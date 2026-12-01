import { buildEatingDisordersWithSimpsonG } from './eatingSimpsonGWrap';
import { EATING_SIMPSON_D as D } from './eatingSimpsonD';
import type { ConcernGuideBuilder } from './types';

const cat = <T>(a: T[] | undefined, b: T[] | undefined): T[] | undefined =>
  a || b ? [...(a ?? []), ...(b ?? [])] : undefined;

/** РПП: досбор гл. 9–10 Симпсон поверх гл. 1–8; файлы статьи не растут. */
export const buildEatingDisordersWithSimpsonD: ConcernGuideBuilder = (tr) => {
  const g = buildEatingDisordersWithSimpsonG(tr);
  const have = g.techniques ?? [];
  return {
    ...g,
    course: cat(g.course, D.course),
    relationship: cat(g.relationship, D.relationship),
    crisis: cat(g.crisis, D.crisis),
    psychoeducation: cat(g.psychoeducation, D.psychoeducation),
    formats: cat(g.formats, D.formats),
    evidence: cat(g.evidence, D.evidence),
    more: cat(g.more, D.more),
    voice: [
      ...(g.voice ?? []),
      tr(
        'Ты не видишь в этом проблемы. Есть ли какой-то другой взгляд? Что эта часть считает необходимым?',
        'Вы не видите в этом проблемы. Есть ли какой-то другой взгляд? Что эта часть считает необходимым?',
      ),
      tr(
        'Какая первая мысль приходит утром? Знакомо ли тебе слово «посредственный»: это твоё слово или так говорил кто-то из семьи?',
        'Какая первая мысль приходит утром? Знакомо ли вам слово «посредственный»: это ваше слово или так говорил кто-то из семьи?',
      ),
    ],
    techniques: [
      ...have,
      ...(
        [
          'behavioral_experiment',
          'pros_cons',
          'future_imagery',
          'flashcards',
        ] as const
      ).filter((t) => !have.includes(t)),
    ],
    sources: g.sources.replace(
      'гл. 1, 2, 3, 4, 5, 6, 7, 8]',
      'гл. 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]',
    ),
  };
};
