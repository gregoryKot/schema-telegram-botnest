import type { TechniqueId } from '../techniqueIds';
import { healthyAdultSkillsTechniques as base } from './healthyAdultRoedigerSkills';

/** «Ещё техники» Здорового Взрослого: к навыкам добавлено дублирование протагониста (Келлогг, гл. 3: поддержка терапевтом самого себя). */
export const healthyAdultSkillsTechniques: TechniqueId[] = [
  ...base,
  'protagonist_doubling',
  'supportive_committee_chairs',
  'decision_force_field',
];
