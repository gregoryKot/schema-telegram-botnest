import type { KelloggCriticTechniqueId } from '../../schemaTherapy/guide/techniqueIds';
import type { TechniqueWorkDef } from './techniqueWork';

/** «Что делали»: техники по книге Келлогга о Критике. */
export const KELLOGG_CRITIC_TECHNIQUE_WORK: Record<
  KelloggCriticTechniqueId,
  TechniqueWorkDef
> = {
  affirming_voice: {
    name: 'Утверждающий голос',
    fields: [
      ['material', 'Из чего собрали голос'],
      ['text', 'Какие слова записали'],
      ['chairs', 'Что звучало со стула Критика и со стула голоса'],
      ['result', 'Что изменилось после'],
    ],
  },
  critic_argument_complexity: {
    name: 'Спор с Критиком и сложное Я',
    fields: [
      ['critic', 'Что говорил Критик'],
      ['answer', 'Что клиент ответил: боль, злость, факты'],
      ['balance', 'Расстановка сил до и после'],
      ['next', 'Что делать между сессиями'],
    ],
  },
};
