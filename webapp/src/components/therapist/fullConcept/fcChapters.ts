// Вопросы всех глав по порядку экрана.
import type { ModeCard } from '../../../../../shared/src/mode/modeCards/types';
import { cyclesQuestions } from './questionsCycles';
import { goalsQuestions } from './questionsGoals';
import { lifeQuestions } from './questionsLife';
import { modesQuestions } from './questionsModes';
import { personQuestions } from './questionsPerson';
import { relationQuestions } from './questionsRelation';
import { rootsQuestions } from './questionsRoots';
import { schemasQuestions } from './questionsSchemas';
import type { FcSources } from './fcSources';
import type { FcExtra } from './useFcExtra';
import type { Doc, FcQuestion } from './fcTypes';

export { FC_SCREEN_CHAPTERS, type FcChapter } from './fcChapterList';

export interface FcBuild {
  concerns: string;
  cards?: Record<string, ModeCard>;
  extra: FcExtra;
  /** id будущих первого случая и первой цели: держатся, пока открыт экран. */
  draft: { cycle: string; goal: string };
}

export function buildQuestions(s: FcSources, doc: Doc, { concerns, cards, extra, draft }: FcBuild): FcQuestion[] {
  return [
    ...personQuestions(s, concerns), ...lifeQuestions(s, doc), ...rootsQuestions(s),
    ...schemasQuestions(s, doc), ...modesQuestions(s, doc, cards),
    ...cyclesQuestions(s, doc, draft.cycle), ...relationQuestions(s, extra), ...goalsQuestions(s, doc, extra, draft.goal),
  ];
}
