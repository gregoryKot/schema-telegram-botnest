import type { TechniqueGuideBuilder } from '../types';
import { buildEmotionalLearningInquiryTechniques } from './emotionalLearningInquiry';
import { buildGroupExercisesReissTechniques } from './groupExercisesReiss';
import { buildDoubleAskingTechniques } from './doubleAskingReiss';

/** Техники книг Стивенс–Рёдигер и Райс–Фогель одним хвостом общего списка. */
export const buildStevensReissTechniques: TechniqueGuideBuilder = (tr) => [
  ...buildEmotionalLearningInquiryTechniques(tr),
  ...buildGroupExercisesReissTechniques(tr),
  ...buildDoubleAskingTechniques(tr),
];
