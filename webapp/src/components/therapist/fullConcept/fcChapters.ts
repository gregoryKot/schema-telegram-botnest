// Главы экрана: подписи, знак и оттенок. Соседние по списку не красятся в один тон.
import type { SignKey } from '../../../../../shared/src/theme/entityLook';
import { PAPER_HUE, type PaperHue } from '../../../../../shared/src/theme/signKeys';
import type { FcChapterKey } from '../../../../../shared/src/therapy/fullConcept/types';
import type { ModeCard } from '../../../../../shared/src/mode/modeCards/types';
import { lifeQuestions } from './questionsLife';
import { modesQuestions } from './questionsModes';
import { personQuestions } from './questionsPerson';
import { rootsQuestions } from './questionsRoots';
import { schemasQuestions } from './questionsSchemas';
import type { FcSources } from './fcSources';
import type { Doc, FcQuestion } from './fcTypes';

export interface FcChapter {
  id: FcChapterKey;
  title: string;
  sub: string;
  sign: SignKey;
  hue: PaperHue;
}

export const FC_SCREEN_CHAPTERS: FcChapter[] = [
  { id: 'person', title: 'Человек и запрос', sub: 'кто это и с чем обращение', sign: 'talk', hue: PAPER_HUE.peach },
  { id: 'life', title: 'Жизнь сейчас', sub: 'шесть сфер и трудности', sign: 'wheel', hue: PAPER_HUE.straw },
  { id: 'roots', title: 'Откуда это', sub: 'детство и потребности', sign: 'roots', hue: PAPER_HUE.sage },
  { id: 'schemas', title: 'Главные схемы', sub: 'что повторяется чаще всего', sign: 'layers', hue: PAPER_HUE.plum },
  { id: 'modes', title: 'Режимы', sub: 'дети, Критик, копинги и Взрослый', sign: 'cluster', hue: PAPER_HUE.sky },
];

export function buildQuestions(s: FcSources, doc: Doc, concerns: string, cards?: Record<string, ModeCard>): FcQuestion[] {
  return [
    ...personQuestions(s, concerns), ...lifeQuestions(s, doc), ...rootsQuestions(s),
    ...schemasQuestions(s, doc), ...modesQuestions(s, doc, cards),
  ];
}
