// Знак карточки группы на вкладках «Техники» и «Для терапевта» «Справочника»: канал метода и раздел.
import type { PracticeGroupId, TechniqueGroupId } from '../../../../shared/src/schemaTherapy/guide';
import type { GuideSign } from '../../components/art/guideSignsModel';

export const TECHNIQUE_GROUP_SIGN: Record<TechniqueGroupId, GuideSign> = {
  relationship: 'together', cognitive: 'pebbles', experiential: 'rescript', behavioral: 'pattern_steps', formulation: 'layers', borrowed: 'join',
};
export const PRACTICE_GROUP_SIGN: Record<PracticeGroupId, GuideSign> = {
  start: 'sheets', stuck: 'pause', hard: 'flare', therapist: 'grounded', method: 'horizon',
};
