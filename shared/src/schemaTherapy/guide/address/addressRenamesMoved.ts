/** Разделы, чьё содержимое переехало: старый адрес → новый. */
export const MOVED_SECTION_RENAMES: Readonly<Record<string, string>> = {
  // Действия сквозных тем «Пути терапии» переехали из «Главное» в «Что делать».
  'phase:mode_order/points': 'phase:mode_order/tasks',
  'phase:session_frame/points': 'phase:session_frame/tasks',
  'phase:novice_checklist/points': 'phase:novice_checklist/tasks',
  // Расхождение «Где сидит терапевт» снято: место терапевта — в шагах техники.
  'technique:body_mode_positions/divergences':
    'technique:body_mode_positions/steps',
  // Расхождение о порядке работы с уходом снято: порядок — в пунктах заметки.
  'note:avoidant_dropout_prevention/divergences':
    'note:avoidant_dropout_prevention/points',
};
