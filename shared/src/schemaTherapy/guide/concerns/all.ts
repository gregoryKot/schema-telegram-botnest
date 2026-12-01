import type { Tr } from '../types';
import { buildAddictionsGuide } from './addictions';
import { buildAdjustmentDisorderGuide } from './adjustment_disorder';
import { buildAdolescentsGuide } from './adolescents';
import { buildAnxietyGuide } from './anxiety';
import { buildBpdGuide } from './bpd';
import { buildClusterCGuide } from './cluster_c';
import { buildCouplesGuide } from './couples';
import { buildDepressionGuide } from './depression';
import { buildInfantRegulationGuide } from './infantRegulation';
import { buildEatingDisordersWithSimpsonK } from './eatingSimpsonKWrap';
import { buildNarcissismGuide } from './narcissism';
import { buildNeurodivergenceGuide } from './neurodivergence';
import { buildOlderAdultsGuide } from './older_adults';
import { buildOcdGuide } from './ocd';
import { buildOtherPersonalityDisordersGuide } from './other_personality_disorders';
import { buildPtsdGuide } from './ptsd';
import { buildRelationshipGuide } from './relationshipStevens';
import type { ConcernGuide, ConcernGuideBuilder } from './types';

export type { ConcernGuide, ConcernGuideBuilder } from './types';
/** Сборщики статей в порядке вкладки. */
export const CONCERN_BUILDERS: ConcernGuideBuilder[] = [
  buildBpdGuide,
  buildNarcissismGuide,
  buildDepressionGuide,
  buildAnxietyGuide,
  buildOcdGuide,
  buildAdjustmentDisorderGuide,
  buildClusterCGuide,
  buildOtherPersonalityDisordersGuide,
  buildAdolescentsGuide,
  buildCouplesGuide,
  buildPtsdGuide,
  buildEatingDisordersWithSimpsonK,
  buildNeurodivergenceGuide,
  buildRelationshipGuide,
  buildInfantRegulationGuide,
  buildAddictionsGuide,
  buildOlderAdultsGuide,
];

/** Все статьи вкладки «Запросы и расстройства». */
export function buildConcernGuides(tr: Tr): ConcernGuide[] {
  return CONCERN_BUILDERS.map((build) => build(tr));
}
