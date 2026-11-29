import type { TechniqueGuideBuilder } from '../types';
import { buildLimitedReparentingTechniques } from './limitedReparenting';
import { patchTechnique } from './patchTechniqueRoedigerSkills';

const parentsLuz = [
  'Ограниченное родительство нужно и самому родителю: терапевт помогает понять и закрыть его потребности (отдых, автономия, удовольствие, самооценка), чтобы они не соперничали с потребностями ребёнка. Роль — «бабушка или дедушка» либо соучастник воспитания [Луз, гл. 15].',
];

/** limited_reparenting с абзацем Луз (гл. 15): основной файл записи не растёт. */
export const buildLimitedReparentingWithLuz: TechniqueGuideBuilder = (tr) =>
  patchTechnique(
    buildLimitedReparentingTechniques(tr),
    'limited_reparenting',
    (t) => ({
      more: [...(t.more ?? []), ...parentsLuz],
      sources: `${t.sources}, [Луз, гл. 15]`,
    }),
  );
