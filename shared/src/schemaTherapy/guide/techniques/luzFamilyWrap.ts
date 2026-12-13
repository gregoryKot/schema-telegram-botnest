import type { TechniqueGuideBuilder } from '../types';
import { luzMark } from '../luzMerge';
import { buildFormulationTechniques } from './formulation';
import { patchTechnique } from './patchTechniqueRoedigerSkills';

const modeMapFamilyLuz = [
  'Карта для семьи [Луз, гл. 16]. На оценке родителям рисуют схемы, режимы и потребности, подписывая их словами родителей. Карта становится ориентиром: к больным точкам подходят постепенно, а картина показывает, что происходит, когда включаются все схемы и режимы сразу.',
  'Сиблинги, облака и шары [Луз, гл. 16]. На карту можно нанести братьев, сестёр и других значимых людей. Детский опыт, который действует сейчас, рисуют мысленными облаками, типичные убеждения и семейные «правила» — воздушными шарами.\nСтрелки показывают, какие режимы и схемы запускают друг друга: так видны порочные круги [Луз, гл. 16].',
];

/** mode_map с дополнением Луз (гл. 16): formulation.ts в бейслайне размера и не растёт. */
export const buildFormulationWithLuz: TechniqueGuideBuilder = (tr) =>
  patchTechnique(buildFormulationTechniques(tr), 'mode_map', (t) => ({
    more: [...(t.more ?? []), ...modeMapFamilyLuz],
    sources: luzMark(t.sources, modeMapFamilyLuz),
  }));
