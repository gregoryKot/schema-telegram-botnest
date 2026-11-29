import type { TechniqueGuideBuilder } from '../types';
import { luzMark } from '../luzMerge';
import { buildHomeworkTechniques } from './homeworkRoedigerSkills';
import { buildChildCareTechniques } from './childCare';
import { patchTechnique } from './patchTechniqueRoedigerSkills';
import { flashcardsLuz, transitionalObjectsLuz } from './luzHomeworkTexts';

export const buildHomeworkWithLuz: TechniqueGuideBuilder = (tr) =>
  patchTechnique(buildHomeworkTechniques(tr), 'flashcards', (t) => ({
    more: [...(t.more ?? []), ...flashcardsLuz],
    sources: luzMark(t.sources, flashcardsLuz),
  }));

/** transitional_objects с дополнениями Луз (гл. 8, 12, 14): основной файл записи не растёт. */
export const buildChildCareWithLuz: TechniqueGuideBuilder = (tr) =>
  patchTechnique(buildChildCareTechniques(tr), 'transitional_objects', (t) => ({
    more: [...(t.more ?? []), ...transitionalObjectsLuz],
    sources: luzMark(t.sources, transitionalObjectsLuz),
  }));
