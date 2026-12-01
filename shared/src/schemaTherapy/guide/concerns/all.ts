import type { Tr } from '../types';
import { buildAddictionsGuide } from './addictions';
import { buildAdjustmentDisorderGuide } from './adjustment_disorder';
import { buildAdolescentsGuide } from './adolescents';
import { buildAnxietyGuide } from './anxiety';
import { buildCouplesGuide } from './couples';
import { buildDepressionGuide } from './depression';
import { buildInfantRegulationGuide } from './infantRegulation';
import { buildEatingDisordersWithSimpsonL } from './eatingSimpsonLWrap';
import {
  buildBpdWithSimpson,
  buildClusterCWithSimpson,
  buildNeurodivergenceWithSimpson,
  buildPtsdWithSimpson,
} from './simpsonConcernsWrap';
import { buildNarcissismGuide } from './narcissism';
import { buildOlderAdultsGuide } from './older_adults';
import { buildOcdGuide } from './ocd';
import { buildOtherPersonalityDisordersGuide } from './other_personality_disorders';
import { buildRelationshipGuide } from './relationshipStevens';
import type { ConcernGuide, ConcernGuideBuilder } from './types';

export type { ConcernGuide, ConcernGuideBuilder } from './types';
/** Сборщики статей в порядке вкладки. */
export const CONCERN_BUILDERS: ConcernGuideBuilder[] = [
  buildBpdWithSimpson,
  buildNarcissismGuide,
  buildDepressionGuide,
  buildAnxietyGuide,
  buildOcdGuide,
  buildAdjustmentDisorderGuide,
  buildClusterCWithSimpson,
  buildOtherPersonalityDisordersGuide,
  buildAdolescentsGuide,
  buildCouplesGuide,
  buildPtsdWithSimpson,
  buildEatingDisordersWithSimpsonL,
  buildNeurodivergenceWithSimpson,
  buildRelationshipGuide,
  buildInfantRegulationGuide,
  buildAddictionsGuide,
  buildOlderAdultsGuide,
];

/** Все статьи вкладки «Запросы и расстройства». */
export function buildConcernGuides(tr: Tr): ConcernGuide[] {
  return CONCERN_BUILDERS.map((build) => build(tr));
}
