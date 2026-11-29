import type { KahyaTechniqueId } from '../../schemaTherapy/guide/techniqueIds';
import type { TechniqueWorkDef } from './techniqueWork';

/** «Что делали»: техники из сборника Кахьи о нейроотличных клиентах. */
export const KAHYA_TECHNIQUE_WORK: Record<KahyaTechniqueId, TechniqueWorkDef> =
  {
    inner_home_resourcing: {
      name: '«Внутренний дом»: ресурсное пространство',
      fields: [
        ['place', 'Каким стал дом'],
        ['figures', 'Какие фигуры и для каких потребностей'],
        ['parts', 'Какие младшие режимы пришли и что почувствовали'],
        ['message', 'Какое послание записали на карточку'],
      ],
    },
  };
