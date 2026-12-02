// Неофициальный режим → официальные схемы, с которыми его связывает источник: режимы SMI-3 — табл. 1 [Мамали, 2026],
// остальные — схемы, которые называет [Эдвардс, 2022]. Ребро хранится только здесь: раздел схемы получает режим в
// modeIds при сборке (guide/schemas/domains.ts). Связи с неофициальными схемами — в их modeIds (guide/schemas/proposed.ts).

// prettier-ignore
export const PROPOSED_MODE_SCHEMAS: Readonly<Record<string, readonly string[]>> = {
  // [Эдвардс, 2022]: схемы названы в описании режима.
  rejected_child: ['defectiveness', 'abandonment', 'social_isolation'],
  terrified_child: ['vulnerability'],
  abused_child: ['mistrust'],
  spoiled_child: ['entitlement'],
  reassurance_seeker: ['dependence'],
  strong_independent: ['dependence', 'defectiveness', 'emotional_deprivation'],
  catastrophiser: ['vulnerability'],
  depressive_ruminator: ['defectiveness', 'abandonment', 'social_isolation', 'failure', 'dependence'],
  social_comparison_ruminator: ['defectiveness', 'failure', 'dependence'],
  // Табл. 1 [Мамали, 2026]: первая схема — та, по которой назван режим.
  alienated_child: ['social_isolation'],
  anxious_child: ['vulnerability'],
  non_individualized_child: ['enmeshment'],
  failed_child: ['failure'],
  intimidated_child: ['subjugation'],
  parentified_child: ['self_sacrifice'],
  attention_demanding_child: ['approval_seeking'],
  pessimistic_child: ['negativity'],
  inhibited_child: ['emotional_inhibition'],
  panicking_child: ['emotion_inhibition_fear'],
  bad_child: ['punitiveness_self'],
  over_diligent_child: ['unrelenting_standards'],
  short_falling_child: ['unrelenting_standards'],
  grandiose_child: ['entitlement'],
  aggrieved_child: ['self_sacrifice'],
  protesting_child: ['punitiveness_self'],
  rebellious_child: ['enmeshment', 'subjugation', 'unrelenting_standards'],
  sulking_child: ['enmeshment', 'insufficient_self_control', 'approval_seeking', 'unrelenting_standards', 'punitiveness_self'],
  punitive_lecturer: ['punitiveness_others'],
  idealizer: ['mistrust'],
  daredevil: ['vulnerability'],
  emotional_daredevil: ['emotion_inhibition_fear'],
  slacker: ['unrelenting_standards'],
  over_merciful: ['punitiveness_others'],
  self_permissive: ['punitiveness_self'],
  over_humble: ['entitlement'],
  emotional_excessiveness: ['emotional_inhibition'],
  winner: ['failure'],
};

/** Неофициальные режимы, которые источник связывает со схемой, в порядке таблицы. */
export function proposedModesOfSchema(schemaId: string): string[] {
  return Object.entries(PROPOSED_MODE_SCHEMAS)
    .filter(([, schemas]) => schemas.includes(schemaId))
    .map(([modeId]) => modeId);
}
