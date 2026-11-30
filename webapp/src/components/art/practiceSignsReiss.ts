// Знаки «Для терапевта» по книге Райс и Фогель: граница, сцена при свидетелях, страница режимов ведущего.
import type { GuideSign } from './guideSignsModel';

export const REISS_PRACTICE_NOTE_SIGN: Record<string, GuideSign> = {
  therapist_coping_with_angry_modes: 'defusion',
  therapist_confronting_avoidance: 'talk_screen',
  group_aggressor_limits: 'edge_line',
  group_witnessed_confrontation: 'recent_scene',
  therapist_schemas_in_group: 'mode_page',
  naming_modes_with_client: 'paper_masks',
  sanction_as_repair: 'unsaid_chairs',
  lying_in_therapy: 'socratic',
  avoidant_dropout_prevention: 'farewell_chair',
  anger_modes_differentiation: 'trauma_lines',
};
