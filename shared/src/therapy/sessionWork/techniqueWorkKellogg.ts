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
  illness_chairwork: {
    name: 'Болезнь на стуле',
    fields: [
      ['illness', 'Что поставили на стул: болезнь или изменение тела'],
      ['feelings', 'Какие чувства прозвучали: гнев, страх, вина, горе'],
      ['beliefs', 'Что сказала болезнь: убеждения о причине и смысле'],
      ['roles', 'Какие роли и части «Я» назвал клиент рядом с болезнью'],
    ],
  },
};
