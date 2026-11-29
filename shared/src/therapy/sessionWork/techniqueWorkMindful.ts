import type { TechniqueWorkDef } from './techniqueWork';

/** «Что делали»: осознанное жонглирование и общение с близкими [ван Фресвайк, гл. 9]. */
export const MINDFUL_TECHNIQUE_WORK = {
  mindful_juggling: {
    name: 'Осознанное жонглирование',
    fields: [
      ['variant', 'Вариант: одиночный или парный'],
      ['reaction', 'Реакция на промах'],
      ['schemas', 'Какие схемы и режимы включились'],
      ['home', 'Практика между сессиями'],
    ],
  },
  mindful_talk_with_close_ones: {
    name: 'Осознанное общение с близкими',
    fields: [
      ['trigger', 'Что напрягло в разговоре'],
      ['pause', 'Что замечено на паузе'],
      ['schemas', 'Какие схемы и режимы'],
      ['talk', 'Разговор о схемах: с кем и что решили'],
    ],
  },
} satisfies Record<string, TechniqueWorkDef>;
