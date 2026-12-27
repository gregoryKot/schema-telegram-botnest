/** Переехавшие разделы справочника; зеркало shared/…/address/addressRenamesMoved.ts (сверка — guide-mark-address.sync.spec.ts). */
export const MOVED_SECTION_RENAMES: Readonly<Record<string, string>> = {
  'phase:mode_order/points': 'phase:mode_order/tasks',
  'phase:session_frame/points': 'phase:session_frame/tasks',
  'phase:novice_checklist/points': 'phase:novice_checklist/tasks',
  'technique:body_mode_positions/divergences':
    'technique:body_mode_positions/steps',
  'note:avoidant_dropout_prevention/divergences':
    'note:avoidant_dropout_prevention/points',
};
