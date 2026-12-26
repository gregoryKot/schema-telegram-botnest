// Главы экрана: подписи, знак и оттенок. Соседние по списку не красятся в один тон.
import type { SignKey } from '../../../../../shared/src/theme/entityLook';
import { PAPER_HUE, type PaperHue } from '../../../../../shared/src/theme/signKeys';
import type { FcChapterKey } from '../../../../../shared/src/therapy/fullConcept/types';
import { lifeQuestions } from './questionsLife';
import { personQuestions } from './questionsPerson';
import { rootsQuestions } from './questionsRoots';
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
];

export function buildQuestions(s: FcSources, doc: Doc, concerns: string): FcQuestion[] {
  return [...personQuestions(s, concerns), ...lifeQuestions(s, doc), ...rootsQuestions(s)];
}
