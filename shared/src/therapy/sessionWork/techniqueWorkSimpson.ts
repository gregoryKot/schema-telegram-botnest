import type { SimpsonTechniqueId } from '../../schemaTherapy/guide/techniqueIdsSimpson';
import type { TechniqueWorkDef } from './techniqueWork';

/** «Что делали»: техники из книги Симпсон о РПП. */
export const SIMPSON_TECHNIQUE_WORK: Record<
  SimpsonTechniqueId,
  TechniqueWorkDef
> = {
  positive_schema_building: {
    name: 'Построение позитивной схемы',
    fields: [
      ['schema', 'Какая схема была активна и как мир виделся из неё'],
      ['memory', 'Какой опыт и воспоминание нашли для позитивной стороны'],
      ['body', 'Какое ощущение в теле усилили'],
      ['next', 'Что заметить в ближайшие дни'],
    ],
  },
};
