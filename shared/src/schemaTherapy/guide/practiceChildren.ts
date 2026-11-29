import type { PracticeNotesBuilder } from './types';
import { buildPracticeTeen } from './practiceTeen';
import { buildPracticeChildImagery } from './practiceChildImagery';
import { buildPracticeParents } from './practiceParents';
import { buildPracticeParentCollusion } from './practiceParentCollusion';

/** «Для терапевта»: заметки по книге «Луз» (подростки и родители, образы с детьми). */
export const buildPracticeChildren: PracticeNotesBuilder = (tr) => [
  ...buildPracticeTeen(tr),
  ...buildPracticeChildImagery(tr),
  ...buildPracticeParents(tr),
  ...buildPracticeParentCollusion(tr),
];
