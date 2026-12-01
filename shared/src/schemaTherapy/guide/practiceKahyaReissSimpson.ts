import type { PracticeNotesBuilder } from './types';
import { buildPracticeKahyaReiss } from './practiceKahyaReiss';
import { buildPracticeEatingSimpson } from './practiceEatingSimpson';
import { buildPracticeBalanceSimpson } from './practiceBalanceSimpson';
import { buildPracticeCstSimpson } from './practiceCstSimpson';
import { buildPracticeEatingGroupSimpson } from './practiceEatingGroupSimpson';
import { buildPracticeEatingJSimpson } from './practiceEatingJSimpson';
import { buildPracticeRecoveryBlocksSimpson } from './practiceRecoveryBlocksSimpson';
import { buildPracticeEatingGroupStuckSimpson } from './practiceEatingGroupStuckSimpson';
import { buildPracticeTherapistChemistrySimpson } from './practiceTherapistChemistrySimpson';

/** «Для терапевта» по книгам Кахья, Райс и Симпсон одним куском для practice.ts. */
export const buildPracticeKahyaReissSimpson: PracticeNotesBuilder = (tr) => [
  ...buildPracticeKahyaReiss(tr),
  ...buildPracticeEatingSimpson(tr),
  ...buildPracticeBalanceSimpson(tr),
  ...buildPracticeCstSimpson(tr),
  ...buildPracticeEatingGroupSimpson(tr),
  ...buildPracticeEatingJSimpson(tr),
  ...buildPracticeRecoveryBlocksSimpson(tr),
  ...buildPracticeEatingGroupStuckSimpson(tr),
  ...buildPracticeTherapistChemistrySimpson(tr),
];
