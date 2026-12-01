import { buildEatingDisordersWithSimpsonD } from './eatingSimpsonDWrap';
import { EATING_SIMPSON_I as I } from './eatingSimpsonI';
import type { ConcernGuideBuilder } from './types';

export const cat = <T>(
  a: T[] | undefined,
  b: T[] | undefined,
): T[] | undefined => (a || b ? [...(a ?? []), ...(b ?? [])] : undefined);

/** Дописывает номера глав в метку «[Симпсон, гл. …]», если их там ещё нет. */
export const withChapters = (sources: string, add: number[]): string =>
  sources.replace(
    /(Симпсон, гл\. )([\d, ]+)\]/,
    (_m, head: string, nums: string) => {
      const have = nums.split(',').map((n) => Number(n.trim()));
      const all = [...new Set([...have, ...add])].sort((a, b) => a - b);
      return `${head}${all.join(', ')}]`;
    },
  );

/** РПП: досбор гл. 12–13 Симпсон поверх гл. 1–10; файлы статьи не растут. */
export const buildEatingDisordersWithSimpsonI: ConcernGuideBuilder = (tr) => {
  const g = buildEatingDisordersWithSimpsonD(tr);
  const have = g.techniques ?? [];
  return {
    ...g,
    course: cat(g.course, I.course),
    relationship: cat(g.relationship, I.relationship),
    crisis: cat(g.crisis, I.crisis),
    formats: cat(g.formats, I.formats),
    more: cat(g.more, I.more),
    voice: [
      ...(g.voice ?? []),
      tr(
        'Кажется, мы оба торопимся. Давай остановимся и посмотрим, что сейчас происходит между нами.',
        'Кажется, мы оба торопимся. Давайте остановимся и посмотрим, что сейчас происходит между нами.',
      ),
    ],
    techniques: [
      ...have,
      ...(['rupture_repair', 'transitional_objects'] as const).filter(
        (t) => !have.includes(t),
      ),
    ],
    sources: withChapters(g.sources, [12, 13]),
  };
};
