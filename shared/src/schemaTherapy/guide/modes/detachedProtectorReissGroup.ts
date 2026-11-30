import type { TechniqueId } from '../techniqueIds';
import { detachedMoreTechniques } from './detachedProtectorRoedigerChairs';

/** «Ещё техники» Отстранённого Защитника плюс бумажные маски из группы по Райс (гл. 9). */
export const detachedMoreWithReiss: TechniqueId[] = [
  ...detachedMoreTechniques,
  'detached_paper_masks',
];
