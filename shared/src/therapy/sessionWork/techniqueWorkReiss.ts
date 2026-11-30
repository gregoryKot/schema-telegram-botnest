import type {
  ReissTechniqueId,
  StevensReissTechniqueId,
} from '../../schemaTherapy/guide/techniqueIdsReiss';
import type { TechniqueWorkDef } from './techniqueWork';
import { STEVENS_TECHNIQUE_WORK } from './techniqueWorkStevens';

/** «Что делали»: групповые упражнения из книги Райс и Фогель. */
export const REISS_TECHNIQUE_WORK: Record<ReissTechniqueId, TechniqueWorkDef> =
  {
    detached_paper_masks: {
      name: 'Бумажные маски Отстранённого Защитника',
      fields: [
        ['who', 'Кто играл Защитника'],
        ['tried', 'Что пробовала группа'],
        ['felt', 'Что чувствовали за масками и снаружи'],
        ['next', 'Какой шаг конфронтации дальше'],
      ],
    },
    boundary_walk_demo: {
      name: 'Граница личного пространства',
      fields: [
        ['line', 'Где клиент обозначил границу'],
        ['answer', 'Что сказал и когда остановил'],
        ['why', 'Почему не остановил раньше'],
        ['practice', 'Что отрепетировали вместо этого'],
      ],
    },
  };

/** Хвост цепочки: Стивенс–Рёдигер и Райс–Фогель. */
export const STEVENS_REISS_TECHNIQUE_WORK: Record<
  StevensReissTechniqueId,
  TechniqueWorkDef
> = { ...STEVENS_TECHNIQUE_WORK, ...REISS_TECHNIQUE_WORK };
