import { cat, withChapters } from './eatingSimpsonIWrap';
import { buildEatingDisordersWithSimpsonZ } from './eatingSimpsonZWrap';
import { EATING_SIMPSON_K as K } from './eatingSimpsonK';
import type { ConcernGuideBuilder } from './types';

/** РПП: досбор гл. 13, 15, 17 Симпсон поверх гл. 1–13; файлы статьи не растут. */
export const buildEatingDisordersWithSimpsonK: ConcernGuideBuilder = (tr) => {
  const g = buildEatingDisordersWithSimpsonZ(tr);
  const have = g.techniques ?? [];
  return {
    ...g,
    course: cat(g.course, K.course),
    relationship: cat(g.relationship, K.relationship),
    formats: cat(g.formats, K.formats),
    evidence: cat(g.evidence, K.evidence),
    comorbidity: cat(g.comorbidity, K.comorbidity),
    more: cat(g.more, K.more),
    voice: [
      ...(g.voice ?? []),
      tr(
        'Что тебе сейчас нужно? А если бы всё было возможно, о чём ты мечтаешь?',
        'Что вам сейчас нужно? А если бы всё было возможно, о чём бы вы мечтали?',
      ),
    ],
    techniques: [
      ...have,
      ...(['need_now_question', 'coping_bypass'] as const).filter(
        (t) => !have.includes(t),
      ),
    ],
    sources: withChapters(g.sources, [13, 15, 17]),
  };
};
