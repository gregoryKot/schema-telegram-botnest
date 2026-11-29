import { type CatalogTopic, w } from './catalogMindfulness';
import { WRITTEN_TECHNIQUES_MORE } from './catalogTechniquesMore';

/** Техники библиотеки сверх основного списка (catalogTechniques.ts в храповике размера). */
export const MORE_TECHNIQUES: readonly CatalogTopic[] = [
  ...WRITTEN_TECHNIQUES_MORE,
  w('emotional_learning_inquiry'),
];
