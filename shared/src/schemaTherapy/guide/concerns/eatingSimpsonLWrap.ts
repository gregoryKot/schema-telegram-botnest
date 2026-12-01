import { cat, withChapters } from './eatingSimpsonIWrap';
import { buildEatingDisordersWithSimpsonZ } from './eatingSimpsonZWrap';
import { EATING_SIMPSON_L as L } from './eatingSimpsonL';
import type { ConcernGuideBuilder } from './types';

/** РПП: досбор гл. 16 Симпсон (случай Одинокого Ребёнка) поверх прежних; файлы статьи не растут. */
export const buildEatingDisordersWithSimpsonL: ConcernGuideBuilder = (tr) => {
  const g = buildEatingDisordersWithSimpsonZ(tr);
  return {
    ...g,
    comorbidity: cat(g.comorbidity, L.comorbidity),
    course: cat(g.course, L.course),
    crisis: cat(g.crisis, L.crisis),
    more: cat(g.more, L.more),
    voice: [
      ...(g.voice ?? []),
      tr(
        'Тебе нечего стыдиться. Ты чувствующая часть меня, и мне важно, что ты есть.',
        'Вам нечего стыдиться. Вы чувствующая часть меня, и мне важно, что вы есть.',
      ),
      tr(
        'Скажи ему: «Я не хочу той жизни, которую ты предлагаешь».',
        'Скажите ему: «Я не хочу той жизни, которую вы предлагаете».',
      ),
      tr(
        'Кто сейчас лучше позаботится о тебе: Здоровый Взрослый или Гиперконтролёр?',
        'Кто сейчас лучше позаботится о вас: Здоровый Взрослый или Гиперконтролёр?',
      ),
    ],
    sources: withChapters(g.sources, [16]),
  };
};
