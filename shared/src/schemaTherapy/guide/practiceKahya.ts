import type { PracticeNotesBuilder } from './types';
import { buildPracticeNeuro } from './practiceNeuro';
import { buildPracticeNeuroLimits } from './practiceNeuroLimits';
import { buildPracticeNeuroPda } from './practiceNeuroPda';

/** «Для терапевта» по книге «Кахья» (нейроотличные клиенты) одним куском для practice.ts. */
export const buildPracticeKahya: PracticeNotesBuilder = (tr) => [
  ...buildPracticeNeuro(tr),
  ...buildPracticeNeuroLimits(tr),
  ...buildPracticeNeuroPda(tr),
];
