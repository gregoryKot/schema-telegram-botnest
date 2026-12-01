import { buildEatingDisordersWithSimpsonD } from './eatingSimpsonDWrap';
import { EATING_SIMPSON_Z as Z } from './eatingSimpsonZ';
import type { ConcernGuideBuilder } from './types';

const cat = <T>(a: T[] | undefined, b: T[] | undefined): T[] | undefined =>
  a || b ? [...(a ?? []), ...(b ?? [])] : undefined;

/** РПП: досбор гл. 11 Симпсон (амбивалентность) поверх гл. 1–10; файлы статьи не растут. */
export const buildEatingDisordersWithSimpsonZ: ConcernGuideBuilder = (tr) => {
  const g = buildEatingDisordersWithSimpsonD(tr);
  const have = g.techniques ?? [];
  return {
    ...g,
    relationship: cat(g.relationship, Z.relationship),
    psychoeducation: cat(g.psychoeducation, Z.psychoeducation),
    crisis: cat(g.crisis, Z.crisis),
    evidence: cat(g.evidence, Z.evidence),
    more: cat(g.more, Z.more),
    voice: [
      ...(g.voice ?? []),
      tr(
        'Мне любопытно, что даёт тебе это сейчас. Расскажи, в чём оно тебя выручает и что тревожит при мысли о другом.',
        'Мне любопытно, что даёт вам это сейчас. Расскажите, в чём оно вас выручает и что тревожит при мысли о другом.',
      ),
    ],
    techniques: [
      ...have,
      ...(
        ['illness_chair_room', 'letters', 'motivational_interviewing'] as const
      ).filter((t) => !have.includes(t)),
    ],
    sources: g.sources.replace(
      'гл. 1, 2, 3, 4, 5, 6, 7, 8, 9, 10]',
      'гл. 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]',
    ),
  };
};
