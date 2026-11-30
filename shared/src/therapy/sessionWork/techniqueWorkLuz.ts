import type { LuzTechniqueId } from '../../schemaTherapy/guide/techniqueIds';
import type { TechniqueWorkDef } from './techniqueWork';

/** «Что делали»: техники из книги Луз и соавторов о схема-терапии с детьми и подростками. */
export const LUZ_TECHNIQUE_WORK: Record<LuzTechniqueId, TechniqueWorkDef> = {
  child_mode_play: {
    name: 'Режимы в игре с ребёнком',
    fields: [
      ['format', 'Чем играли: куклы, история, фигурки'],
      ['modes', 'Какие режимы появились'],
      ['needs', 'Какие потребности видны'],
      ['next', 'Что перенести в жизнь'],
    ],
  },
  inner_house: {
    name: 'Внутренний дом',
    fields: [
      ['floors', 'Какие этажи собрали'],
      ['modes', 'Какие режимы и их порядок'],
      ['schemes', 'Какие схемы и предметы'],
      ['next', 'К чему вернуться'],
    ],
  },
  parental_presence: {
    name: 'Родительское присутствие',
    fields: [
      ['scene', 'На какой сцене тренировали границу'],
      ['mode', 'Какой режим родителя включился'],
      ['step', 'Какую ступень навыка взяли'],
      ['next', 'Что попробовать дома'],
    ],
  },
  family_mapping: {
    name: 'Семейная карта и скульптура',
    fields: [
      ['format', 'Доска, круги, скульптура или сцена'],
      ['patterns', 'Что стало видно в отношениях'],
      ['hypotheses', 'Какие схемы и режимы предположили'],
      ['next', 'О чём спросить дальше'],
    ],
  },
};
