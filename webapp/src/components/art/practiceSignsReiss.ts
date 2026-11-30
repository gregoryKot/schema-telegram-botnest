// Знаки «Для терапевта» по книге Райс и Фогель: граница, сцена при свидетелях, страница режимов ведущего.
import type { GuideSign } from './guideSignsModel';

export const REISS_PRACTICE_NOTE_SIGN: Record<string, GuideSign> = {
  group_aggressor_limits: 'edge_line',
  group_witnessed_confrontation: 'recent_scene',
  therapist_schemas_in_group: 'mode_page',
  avoidant_dropout_prevention: 'paper_masks',
  anger_modes_differentiation: 'trauma_lines',
};
