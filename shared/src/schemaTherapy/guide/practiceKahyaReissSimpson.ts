import type { PracticeNotesBuilder } from './types';
import { buildPracticeKahyaReiss } from './practiceKahyaReiss';
import { buildPracticeEatingSimpson } from './practiceEatingSimpson';

/** «Для терапевта» по книгам Кахья, Райс и Симпсон одним куском для practice.ts. */
export const buildPracticeKahyaReissSimpson: PracticeNotesBuilder = (tr) => [
  ...buildPracticeKahyaReiss(tr),
  ...buildPracticeEatingSimpson(tr),
];
