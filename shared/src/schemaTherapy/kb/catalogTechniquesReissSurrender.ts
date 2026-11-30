import { type CatalogTopic, w } from './catalogMindfulness';
import { WRITTEN_TECHNIQUES_TAIL as PREV_TAIL } from './catalogTechniquesReiss';

/** Хвост библиотеки техник: Райс–Фогель, пачка 5 (двойные вопросы). */
export const WRITTEN_TECHNIQUES_TAIL: readonly CatalogTopic[] = [
  ...PREV_TAIL,
  w('double_asking'),
];
