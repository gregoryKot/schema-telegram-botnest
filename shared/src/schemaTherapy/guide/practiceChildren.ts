import type { PracticeNotesBuilder } from './types';
import { buildPracticeTeen } from './practiceTeen';
import { buildPracticeChildImagery } from './practiceChildImagery';
import { buildPracticeParentsNeuro } from './practiceParentsNeuro';
import { buildPracticeParentCollusion } from './practiceParentCollusion';
import { buildPracticeSchool } from './practiceSchool';
import { buildPracticeChildGroup } from './practiceChildGroup';

/** «Для терапевта»: заметки по книге «Луз» (подростки и родители, образы с детьми). */
export const buildPracticeChildren: PracticeNotesBuilder = (tr) => [
  ...buildPracticeTeen(tr),
  ...buildPracticeChildImagery(tr),
  ...buildPracticeParentsNeuro(tr),
  ...buildPracticeParentCollusion(tr),
  ...buildPracticeSchool(tr),
  ...buildPracticeChildGroup(tr),
];
