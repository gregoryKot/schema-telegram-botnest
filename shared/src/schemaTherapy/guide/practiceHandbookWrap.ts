import type { PracticeNotesBuilder } from './types';
import {
  caseConceptMoreAll as caseConceptBase,
  historyInterviewMoreAll as historyBase,
} from './practiceRafaeliAssess';
import { questionnairesMoreAll as questionnairesBase } from './questionnairesMore';
import { buildPracticeChannelsYoung } from './practiceChannelsYoung';
import { buildPracticeAssessment } from './practiceAssessment';
import {
  caseConceptHandbookMore,
  lifeHistoryHandbookMore,
  problemListHandbookMore,
  techniqueMapHandbookMore,
  ysqTalkHandbookMore,
} from './practiceHandbookMore';

/** Склейки «прежнее + Хендбук»: старые файлы держат тот же размер, новое — в practiceHandbookMore.ts. */
export const caseConceptMoreAll: string[] = [
  ...caseConceptBase,
  ...caseConceptHandbookMore,
];
export const historyInterviewMoreAll: string[] = [
  ...historyBase,
  ...lifeHistoryHandbookMore,
];
export const questionnairesMoreAll: string[] = [
  ...questionnairesBase,
  ...ysqTalkHandbookMore,
];

export const buildPracticeChannelsHandbook: PracticeNotesBuilder = (tr) =>
  buildPracticeChannelsYoung(tr).map((n) => ({
    ...n,
    more: techniqueMapHandbookMore,
    sources: `${n.sources}, [Хендбук, гл. III.3]`,
  }));

/** «С какой жалобой приходит какой режим» + список проблем по Парсонсу (гл. II.1). */
export const buildPracticeAssessmentHandbook: PracticeNotesBuilder = (tr) =>
  buildPracticeAssessment(tr).map((n) =>
    n.id === 'complaint_to_mode'
      ? {
          ...n,
          more: [...(n.more ?? []), ...problemListHandbookMore],
          sources: `${n.sources}, [Хендбук, гл. II.1]`,
        }
      : n,
  );
