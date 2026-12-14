// Знаки «Для терапевта» по Рёдигеру: два полюса потребностей — знак потребности в автономии (стебель на опоре: второй полюс рядом с привязанностью); баланс сессии — две оси; шесть процессов — строки оценки.
import type { GuideSign } from './guideSignsModel';
import { KELLOGG_PRACTICE_NOTE_SIGN } from './practiceSignsKellogg';
export const ROEDIGER_PRACTICE_NOTE_SIGN: Record<string, GuideSign> = {
  ...KELLOGG_PRACTICE_NOTE_SIGN, // Келлогг — здесь же: guideSignsModel.ts не растёт
  attachment_assertiveness_poles: 'need_autonomy',
  assertiveness_values: 'assertive_voice',
  session_balance_axes: 'balance_axes',
  healthy_adult_six_processes: 'review_rows',
  stabilization_first: 'monitor_ring',
  partner_in_individual_therapy: 'friend_pair',
  therapist_attraction_to_client: 'feeling_scale',
  four_intervention_levels: 'diary_columns',
};
