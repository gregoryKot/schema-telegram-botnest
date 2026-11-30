import type { KelloggDreamTechniqueId } from '../../schemaTherapy/guide/techniqueIds';
import type { TechniqueWorkDef } from './techniqueWork';

/** «Что делали»: сон на стульях по Келлоггу (пачка 9). */
export const KELLOGG_DREAM_TECHNIQUE_WORK: Record<
  KelloggDreamTechniqueId,
  TechniqueWorkDef
> = {
  dream_chairwork: {
    name: 'Сон на стульях',
    fields: [
      ['dream', 'Какой сон разбирали'],
      ['images', 'Какие образы озвучили'],
      ['dialogue', 'Что сказали стороны друг другу'],
      ['taken', 'Что клиент решил взять у каждой'],
    ],
  },
};
