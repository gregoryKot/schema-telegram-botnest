import type { KelloggTechniqueId } from '../../schemaTherapy/guide/techniqueIds';
import type { TechniqueWorkDef } from './techniqueWork';

/** «Что делали»: техники из книги Келлогга о технике «пустого стула». */
export const KELLOGG_TECHNIQUE_WORK: Record<
  KelloggTechniqueId,
  TechniqueWorkDef
> = {
  grief_chairwork: {
    name: 'Стулья горя и недосказанного',
    fields: [
      ['person', 'Кто на стуле: человек, место или мечта'],
      ['emotions', 'Какие чувства прозвучали: гнев, любовь, горе'],
      ['choice', 'Что выбрал клиент: отпустить или оставить связь'],
      ['next', 'Что дальше'],
    ],
  },
  assertiveness_rehearsal: {
    name: 'Репетиция уверенного разговора',
    fields: [
      ['situation', 'Какой разговор репетировали и с кем'],
      ['said', 'Что клиент сказал: главные фразы'],
      ['blocks', 'Какие мысли, чувства или образы мешали'],
      ['next', 'Что дальше: когда разговор в жизни'],
    ],
  },
  substance_relationship_chairwork: {
    name: 'Диалог с веществом на стульях',
    fields: [
      ['substance', 'С каким веществом говорили и каким был его образ'],
      ['emotions', 'Какие чувства прозвучали: гнев, горе, любовь, страх'],
      ['decision', 'Что клиент решил и что сказал веществу'],
      ['next', 'Что дальше: ситуации риска, план'],
    ],
  },
};
