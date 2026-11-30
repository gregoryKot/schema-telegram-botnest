import type { KelloggTechniqueId } from '../../../../shared/src/schemaTherapy/guide/techniqueIds';
import type { GuideSign } from './guideSignsModel';

export const KELLOGG_TECHNIQUE_SIGN: Record<KelloggTechniqueId, GuideSign> = {
  grief_chairwork: 'unsaid_chairs',
  assertiveness_rehearsal: 'assertive_voice',
  illness_chairwork: 'illness_chairs',
  supportive_committee_chairs: 'love_committee',
  decision_force_field: 'force_field',
  protagonist_doubling: 'join',
  substance_relationship_chairwork: 'coping_surrender',
};
