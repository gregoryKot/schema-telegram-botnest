import { type CatalogTopic, w } from './catalogMindfulness';
import { WRITTEN_TECHNIQUES_TAIL } from './catalogTechniquesReissSurrender';

/** Техники библиотеки сверх основного списка (catalogTechniques.ts в храповике размера). */
export const MORE_TECHNIQUES: readonly CatalogTopic[] = [
  ...WRITTEN_TECHNIQUES_TAIL,
  w('emotional_learning_inquiry'),
];
