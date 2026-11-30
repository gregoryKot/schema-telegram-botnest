import type { PracticeNotesBuilder } from './types';
import { buildPracticeKahya } from './practiceKahya';
import { buildPracticeFourLevelsReiss } from './practiceFourLevelsReiss';
import { buildPracticeAvoidantReiss } from './practiceAvoidantReiss';
import { buildPracticeAngerModesReiss } from './practiceAngerModesReiss';

/** «Для терапевта» по книгам Кахья и Райс одним куском для practice.ts. */
export const buildPracticeKahyaReiss: PracticeNotesBuilder = (tr) => [
  ...buildPracticeKahya(tr),
  ...buildPracticeFourLevelsReiss(tr),
  ...buildPracticeAvoidantReiss(tr),
  ...buildPracticeAngerModesReiss(tr),
];
