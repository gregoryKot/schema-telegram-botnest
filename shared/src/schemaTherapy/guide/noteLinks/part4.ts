import type { NoteLinks } from './types';

/** Связи заметок «Для терапевта» с режимами, схемами и техниками: часть 4. */
export const PRACTICE_NOTE_LINKS_4: Record<string, NoteLinks> = {
  culture_and_needs: { modeIds: ['vulnerable_child'] },
  critic_approaches_compared: {
    modeIds: ['punitive_critic'],
    techniques: ['mode_interview', 'affirming_voice'],
  },
  mindfulness_programs: { techniques: ['mindfulness'] },
  mbst_protocol: {
    schemaIds: [
      'insufficient_self_control',
      'unrelenting_standards',
      'abandonment',
    ],
    techniques: ['mindfulness'],
  },
  mbst_sessions: { modeIds: ['vulnerable_child'], schemaIds: ['failure'] },
  rejection_sensitivity: {
    modeIds: ['vulnerable_child', 'detached_protector', 'punitive_critic'],
    schemaIds: [
      'social_isolation',
      'unrelenting_standards',
      'mistrust',
      'defectiveness',
      'failure',
    ],
    techniques: ['chairwork'],
  },
  positive_schemas: { techniques: ['chairwork', 'motivational_interviewing'] },
  mbst_group_difficulties: {
    modeIds: ['vulnerable_child', 'detached_self_soother', 'punitive_critic'],
    schemaIds: [
      'insufficient_self_control',
      'unrelenting_standards',
      'mistrust',
      'failure',
      'self_sacrifice',
    ],
  },
  couple_therapy_stages: {
    modeIds: ['vulnerable_child', 'demanding_critic'],
    schemaIds: ['entitlement'],
    techniques: ['empathic_confrontation'],
  },
  couple_session_setup: { techniques: ['healthy_adult_imagery'] },
  emotional_learning: {
    schemaIds: ['mistrust', 'defectiveness'],
    techniques: ['emotional_learning_inquiry'],
  },
  infant_modes: {
    modeIds: [
      'vulnerable_child',
      'enraged_child',
      'detached_protector',
      'detached_self_soother',
      'punitive_critic',
      'bully_attack',
    ],
  },
  neuro_session_adaptations: { modeIds: ['detached_protector'] },
  affirming_limit_setting: {
    modeIds: ['self_aggrandiser'],
    techniques: ['imagery_rescripting', 'chairwork', 'empathic_confrontation'],
  },
  demand_avoidance_stance: {
    schemaIds: [
      'unrelenting_standards',
      'mistrust',
      'vulnerability',
      'failure',
    ],
    techniques: ['imagery_rescripting', 'chairwork', 'empathic_confrontation'],
  },
  four_intervention_levels: {
    modeIds: ['self_aggrandiser'],
    techniques: [
      'flashcards',
      'limited_reparenting',
      'imagery_rescripting',
      'chairwork',
      'historical_role_play',
      'empathic_confrontation',
    ],
  },
  avoidant_dropout_prevention: { modeIds: ['avoidant_protector'] },
  anger_modes_differentiation: {
    modeIds: [
      'angry_child',
      'enraged_child',
      'angry_protector',
      'bully_attack',
    ],
    techniques: ['empathic_confrontation'],
  },
  eating_assessment: {
    modeIds: ['helpless_surrenderer', 'detached_protector', 'overcontroller'],
    schemaIds: ['abandonment'],
  },
  critic_or_overcontroller: {
    modeIds: [
      'vulnerable_child',
      'helpless_surrenderer',
      'flagellating_oc',
      'overcontroller',
    ],
    techniques: ['coping_bypass'],
  },
  connection_limits_balance: {
    modeIds: ['overcontroller'],
    techniques: ['empathic_confrontation'],
  },
  cst_bulimia: {
    modeIds: [
      'vulnerable_child',
      'angry_child',
      'impulsive_child',
      'helpless_surrenderer',
      'detached_self_soother',
      'overcontroller',
    ],
    techniques: ['healthy_adult_imagery'],
  },
  eating_group: {
    modeIds: [
      'guilt_critic',
      'vulnerable_child',
      'undisciplined_child',
      'helpless_surrenderer',
      'detached_protector',
      'demanding_critic',
      'overcontroller',
    ],
    schemaIds: ['abandonment'],
    techniques: ['healthy_adult_plan'],
  },
  healthy_adult_messages: {
    modeIds: ['vulnerable_child'],
    schemaIds: [
      'emotional_deprivation',
      'social_isolation',
      'insufficient_self_control',
      'approval_seeking',
      'unrelenting_standards',
      'abandonment',
      'defectiveness',
      'mistrust',
      'subjugation',
      'dependence',
    ],
  },
  eating_recovery_blocks: {
    modeIds: [
      'attention_seeker',
      'guilt_critic',
      'vulnerable_child',
      'abandoned_child',
      'dependent_child',
      'angry_child',
      'impulsive_child',
      'undisciplined_child',
      'compliant_surrenderer',
      'detached_protector',
      'detached_self_soother',
      'avoidant_protector',
      'angry_protector',
      'perfectionistic_oc',
      'suspicious_oc',
      'demanding_critic',
      'punitive_critic',
      'self_aggrandiser',
    ],
  },
  eating_group_stuck: {
    modeIds: ['vulnerable_child', 'demanding_critic', 'overcontroller'],
    schemaIds: ['self_sacrifice', 'failure'],
  },
  therapist_chemistry_eating: {
    modeIds: ['vulnerable_child', 'angry_child', 'detached_protector'],
    schemaIds: ['unrelenting_standards', 'self_sacrifice'],
    techniques: ['empathic_confrontation'],
  },
  chairwork_dose: { modeIds: ['vulnerable_child', 'detached_protector'] },
  difficult_relationship_chairwork: { techniques: ['chairwork'] },
  paradoxical_change_chairs: { modeIds: ['punitive_critic'] },
};
