import type { NoteLinks } from './types';

/** Связи заметок «Для терапевта» с режимами, схемами и техниками: часть 3. */
export const PRACTICE_NOTE_LINKS_3: Record<string, NoteLinks> = {
  experiential_avoidance: {
    modeIds: ['abandoned_child', 'detached_protector', 'punitive_critic'],
    techniques: ['mode_dialogue_imagery', 'healthy_adult_imagery'],
  },
  exact_scene: {
    modeIds: ['angry_protector'],
    schemaIds: [
      'unrelenting_standards',
      'abandonment',
      'mistrust',
      'subjugation',
    ],
    techniques: ['empathic_confrontation'],
  },
  change_blocks: {
    modeIds: ['vulnerable_child', 'angry_child', 'undisciplined_child'],
    schemaIds: [
      'unrelenting_standards',
      'abandonment',
      'failure',
      'entitlement',
      'subjugation',
      'self_sacrifice',
    ],
    techniques: ['empathic_confrontation'],
  },
  homework_not_done: {
    modeIds: [
      'vulnerable_child',
      'abandoned_child',
      'angry_child',
      'detached_protector',
      'punitive_critic',
    ],
    schemaIds: [
      'social_isolation',
      'mistrust',
      'defectiveness',
      'dependence',
      'failure',
      'self_sacrifice',
    ],
    techniques: ['empathic_confrontation', 'behavioral_experiment'],
  },
  crisis_call: {
    modeIds: [
      'vulnerable_child',
      'abandoned_child',
      'angry_child',
      'detached_protector',
      'punitive_critic',
    ],
  },
  mode_flipping: {
    modeIds: [
      'vulnerable_child',
      'abandoned_child',
      'detached_protector',
      'avoidant_protector',
      'angry_protector',
      'punitive_critic',
      'self_aggrandiser',
      'bully_attack',
    ],
  },
  ending_phase: {
    modeIds: ['vulnerable_child', 'detached_protector'],
    schemaIds: ['social_isolation', 'abandonment', 'defectiveness'],
  },
  complex_trauma: {
    modeIds: ['vulnerable_child', 'detached_protector', 'punitive_critic'],
    techniques: ['imagery_rescripting'],
  },
  premature_ending: {
    modeIds: ['angry_protector', 'punitive_critic'],
    schemaIds: [
      'unrelenting_standards',
      'abandonment',
      'mistrust',
      'failure',
      'entitlement',
      'self_sacrifice',
    ],
  },
  cbt_with_schemas: {
    modeIds: ['vulnerable_child', 'detached_protector', 'punitive_critic'],
    schemaIds: ['mistrust'],
    techniques: ['empathic_confrontation', 'behavioral_experiment'],
  },
  teen_parent_triangle: {
    modeIds: ['demanding_critic', 'punitive_critic'],
    schemaIds: ['defectiveness'],
  },
  parent_work: {
    modeIds: [
      'vulnerable_child',
      'detached_protector',
      'demanding_critic',
      'punitive_critic',
    ],
    schemaIds: [
      'unrelenting_standards',
      'defectiveness',
      'vulnerability',
      'subjugation',
    ],
    techniques: ['empathic_confrontation'],
  },
  parent_child_collusion: {
    modeIds: [
      'vulnerable_child',
      'lonely_child',
      'dependent_child',
      'impulsive_child',
      'detached_protector',
      'demanding_critic',
      'bully_attack',
    ],
    schemaIds: [
      'unrelenting_standards',
      'mistrust',
      'defectiveness',
      'entitlement',
      'self_sacrifice',
    ],
  },
  school_work: {
    schemaIds: [
      'social_isolation',
      'insufficient_self_control',
      'unrelenting_standards',
      'mistrust',
      'defectiveness',
      'failure',
      'entitlement',
      'subjugation',
    ],
  },
  child_group: {
    modeIds: ['vulnerable_child', 'angry_child', 'detached_protector'],
  },
  suitability: {
    schemaIds: ['defectiveness', 'dependence', 'entitlement', 'subjugation'],
  },
  imagery_avoidance: { modeIds: ['detached_protector'] },
  life_decisions: { techniques: ['empathic_confrontation'] },
  schemas_in_session: {
    schemaIds: ['unrelenting_standards', 'entitlement', 'self_sacrifice'],
    techniques: ['empathic_confrontation'],
  },
  therapist_schema_scenarios: {
    modeIds: ['vulnerable_child', 'demanding_critic'],
    schemaIds: [
      'emotional_deprivation',
      'social_isolation',
      'insufficient_self_control',
      'unrelenting_standards',
      'abandonment',
      'mistrust',
      'defectiveness',
      'dependence',
      'failure',
      'entitlement',
      'subjugation',
      'self_sacrifice',
      'negativity',
    ],
    techniques: ['empathic_confrontation'],
  },
  same_behavior_by_schema: {
    schemaIds: [
      'emotional_deprivation',
      'unrelenting_standards',
      'abandonment',
      'mistrust',
      'defectiveness',
      'dependence',
      'failure',
      'self_sacrifice',
    ],
  },
  mode_work_when: {
    modeIds: [
      'vulnerable_child',
      'impulsive_child',
      'detached_protector',
      'demanding_critic',
    ],
    schemaIds: ['vulnerability', 'enmeshment'],
  },
  mode_work_steps: {
    modeIds: ['vulnerable_child', 'detached_protector'],
    techniques: [
      'mode_map',
      'pros_cons',
      'mode_dialogue_imagery',
      'chairwork',
      'mode_interview',
      'empathic_confrontation',
    ],
  },
  schema_channel_map: {
    schemaIds: [
      'social_isolation',
      'insufficient_self_control',
      'approval_seeking',
      'unrelenting_standards',
      'abandonment',
      'mistrust',
      'defectiveness',
      'dependence',
      'vulnerability',
      'failure',
      'entitlement',
      'subjugation',
      'self_sacrifice',
      'negativity',
    ],
    techniques: ['empathic_confrontation', 'socratic_dialogue'],
  },
  reparenting_forms: {
    modeIds: ['vulnerable_child', 'self_aggrandiser'],
    schemaIds: ['emotional_deprivation', 'defectiveness'],
  },
  attachment_assertiveness_poles: {
    modeIds: [
      'vulnerable_child',
      'angry_child',
      'compliant_surrenderer',
      'detached_protector',
      'detached_self_soother',
    ],
  },
  session_balance_axes: {
    modeIds: ['vulnerable_child'],
    techniques: ['empathic_confrontation', 'motivational_interviewing'],
  },
  stabilization_first: { modeIds: ['vulnerable_child'] },
  partner_in_individual_therapy: { techniques: ['couple_mode_cycle'] },
  therapist_attraction_to_client: {
    schemaIds: ['emotional_deprivation', 'abandonment'],
  },
  mode_states: { modeIds: ['vulnerable_child', 'impulsive_child'] },
  limited_reparenting_style: {
    modeIds: [
      'vulnerable_child',
      'angry_child',
      'undisciplined_child',
      'detached_protector',
      'demanding_critic',
      'punitive_critic',
    ],
    techniques: ['empathic_confrontation'],
  },
};
