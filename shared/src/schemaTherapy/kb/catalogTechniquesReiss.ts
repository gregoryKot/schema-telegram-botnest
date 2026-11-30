import { type CatalogTopic, w } from './catalogMindfulness';
import { WRITTEN_TECHNIQUES_MORE } from './catalogTechniquesMore';

/** Хвост библиотеки техник: книги Стивенс–Рёдигер и Райс–Фогель. */
export const WRITTEN_TECHNIQUES_TAIL: readonly CatalogTopic[] = [
  ...WRITTEN_TECHNIQUES_MORE,
  w('boundary_walk_demo'),
  w('detached_paper_masks'),
];
