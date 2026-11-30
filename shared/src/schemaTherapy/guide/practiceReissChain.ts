import type { PracticeNotesBuilder } from './types';
import { buildPracticeGroupEcReiss as groupEc } from './practiceGroupEcReiss';
import { buildPracticeAggrandiserReiss } from './practiceAggrandiserReiss';

/** Заметки «Для терапевта» по Райс: группа (гл. 9) и Самовозвеличиватель с Манипулятором (гл. 7–8). */
export const buildPracticeGroupEcReiss: PracticeNotesBuilder = (tr) => [
  ...groupEc(tr),
  ...buildPracticeAggrandiserReiss(tr),
];
