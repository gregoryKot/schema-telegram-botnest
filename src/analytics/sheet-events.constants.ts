// Печатные листы упражнений: какие бывают и откуда их скачивают. Копия id из
// webapp/src/worksheets/sheets/request.ts; сверка — sheet-events.sync.spec.ts (№4).
export const SHEET_IDS = [
  'belief',
  'schema',
  'mode',
  'letter',
  'safe',
  'wheel',
  'warm',
  'phrase',
  'flashcard',
  'schema_diary',
  'mode_diary',
  'mode_week',
  'gratitude',
  'tracker_week',
  'own_task',
  'case',
] as const;

export const SHEET_PLACES = [
  'exercise',
  'diary',
  'task',
  'assign',
  'concept',
] as const;
