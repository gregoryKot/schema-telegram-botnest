import type { PracticeNotesBuilder } from './types';
import { buildPracticeKahya } from './practiceKahya';
import { buildPracticeFourLevelsReiss } from './practiceFourLevelsReiss';

/** «Для терапевта» по книгам Кахья и Райс одним куском для practice.ts. */
export const buildPracticeKahyaReiss: PracticeNotesBuilder = (tr) => [
  ...buildPracticeKahya(tr),
  ...buildPracticeFourLevelsReiss(tr),
];
