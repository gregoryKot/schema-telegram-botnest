import type { NoteLinks } from './types';

/** Связи заметок «Для терапевта» с режимами, схемами и техниками: часть 5. */
export const PRACTICE_NOTE_LINKS_5: Record<string, NoteLinks> = {
  chatting: {
    modeIds: ['detached_protector', 'self_aggrandiser'],
    techniques: ['coping_bypass'],
  },
  therapist_happy_child: {
    modeIds: ['happy_child', 'good_parent'],
    techniques: ['play_and_joy'],
  },
  self_practice_reflection: {
    techniques: ['safe_place_imagery', 'body_grounding'],
  },
  therapist_self_conceptualization: {
    modeIds: ['healthy_adult', 'happy_child'],
    techniques: ['mode_map'],
  },
  body_cues_therapist: { modeIds: ['vulnerable_child'] },
  sanction_as_repair: {
    modeIds: ['healthy_adult'],
    techniques: ['limit_setting', 'empathic_confrontation'],
  },
  stages_of_change: {
    modeIds: ['healthy_adult'],
    techniques: [
      'mode_map',
      'pros_cons',
      'empathic_confrontation',
      'coping_bypass',
    ],
  },
  emdr: { techniques: ['imagery_rescripting'] },
  healthy_adult_six_processes: {
    modeIds: ['healthy_adult'],
    techniques: ['defusion', 'mindfulness', 'values_overview'],
  },
  two_levels_of_experience: {
    schemaIds: ['defectiveness'],
    techniques: [
      'limited_reparenting',
      'imagery_rescripting',
      'mode_management_plan',
    ],
  },
  mbst_suitability: { techniques: ['mindfulness'] },
  chairwork_as_craft: { techniques: ['chairwork'] },
  chairwork_therapist_stance: {
    modeIds: ['healthy_adult'],
    techniques: ['chairwork', 'limited_reparenting'],
  },
  chairwork_therapist_roles: { techniques: ['chairwork'] },
  assertiveness_values: { techniques: ['assertiveness_rehearsal'] },
  cultural_values_chairs: { techniques: ['chairwork'] },
  therapist_self_support: {
    modeIds: ['healthy_adult'],
    techniques: ['chairwork', 'protagonist_doubling'],
  },
  multiplicity_of_self: {
    modeIds: ['healthy_adult'],
    techniques: ['chairwork'],
  },
  introjection_chairs: {
    modeIds: ['demanding_critic', 'punitive_critic'],
    techniques: ['chairwork'],
  },
  silent_client: {
    modeIds: [
      'detached_protector',
      'avoidant_protector',
      'punitive_critic',
      'stubborn_child',
      'compliant_surrenderer',
    ],
    schemaIds: ['subjugation'],
    techniques: ['limited_reparenting', 'empathic_confrontation'],
  },
  advice_seeking: {
    modeIds: [
      'dependent_child',
      'helpless_surrenderer',
      'compliant_surrenderer',
    ],
    schemaIds: ['dependence', 'emotional_deprivation', 'negativity'],
    techniques: ['limited_reparenting'],
  },
};
