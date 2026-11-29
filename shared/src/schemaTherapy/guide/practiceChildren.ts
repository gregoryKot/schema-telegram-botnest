import type { PracticeNotesBuilder } from './types';
import { buildPracticeTeen } from './practiceTeen';
import { buildPracticeChildImagery } from './practiceChildImagery';
import { buildPracticeParentsMore } from './practiceParentsMore';
import { buildPracticeParentCollusion } from './practiceParentCollusion';
import { buildPracticeSchool } from './practiceSchool';
import { buildPracticeChildGroup } from './practiceChildGroup';

/** «Для терапевта»: заметки по книге «Луз» (подростки и родители, образы с детьми). */
export const buildPracticeChildren: PracticeNotesBuilder = (tr) => [
  ...buildPracticeTeen(tr),
  ...buildPracticeChildImagery(tr),
  ...buildPracticeParentsMore(tr),
  ...buildPracticeParentCollusion(tr),
  ...buildPracticeSchool(tr),
  ...buildPracticeChildGroup(tr),
];
