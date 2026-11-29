import type { TechniqueGuideBuilder } from '../types';
import { buildHomeworkTechniques } from './homeworkRoedigerSkills';
import { buildChildCareTechniques } from './childCare';
import { patchTechnique } from './patchTechniqueRoedigerSkills';
import { flashcardsLuz, transitionalObjectsLuz } from './luzHomeworkTexts';

/** flashcards с дополнениями Луз (гл. 12, 14): основной файл записи не растёт. */
export const buildHomeworkWithLuz: TechniqueGuideBuilder = (tr) =>
  patchTechnique(buildHomeworkTechniques(tr), 'flashcards', (t) => ({
    more: [...(t.more ?? []), ...flashcardsLuz],
    sources: `${t.sources}, [Луз, гл. 12], [Луз, гл. 14]`,
  }));

/** transitional_objects с дополнениями Луз (гл. 8, 12, 14): основной файл записи не растёт. */
export const buildChildCareWithLuz: TechniqueGuideBuilder = (tr) =>
  patchTechnique(buildChildCareTechniques(tr), 'transitional_objects', (t) => ({
    more: [...(t.more ?? []), ...transitionalObjectsLuz],
    sources: `${t.sources}, [Луз, гл. 8], [Луз, гл. 12], [Луз, гл. 14]`,
  }));
