import type { GuideSign } from './guideSignsModel';
import { COUPLES_PRACTICE_NOTE_SIGN } from './practiceSignsCouples';
import { REISS_PRACTICE_NOTE_SIGN } from './practiceSignsReiss';

/** Знаки «Для терапевта» книг о парах, группе по Райс и о РПП (Симпсон): хвост общей таблицы. */
export const COUPLES_REISS_PRACTICE_NOTE_SIGN: Record<string, GuideSign> = {
  ...COUPLES_PRACTICE_NOTE_SIGN,
  ...REISS_PRACTICE_NOTE_SIGN,
  eating_assessment: 'illness_chairs',
  critic_or_overcontroller: 'double_ask',
  connection_limits_balance: 'balance_grid',
  cst_bulimia: 'phase_steps',
  eating_group: 'group_ring',
  healthy_adult_messages: 'adult_voice',
  eating_hindering_modes: 'blocking_modes',
  eating_group_stuck: 'stuck_gate',
  therapist_chemistry_eating: 'chemistry_pair',
  group_formats: 'group_formats',
  group_inpatient: 'group_inpatient',
  group_brief_cbt: 'group_brief_steps',
  group_psychodynamic: 'group_depth',
};
