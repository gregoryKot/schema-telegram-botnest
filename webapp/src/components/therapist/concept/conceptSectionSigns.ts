import type { SignKey } from '../../../../../shared/src/theme/entityLook';
import type { ConceptTextField } from '../../../../../shared/src/therapy/clientSheetHelpers';

// Знаки разделов концептуализации (docs/archive/APP_2026-11.md, b33): знак раздела вида «Поля». Стили совладания — один знак (три подряд читались шумом).
export const SECTION_SIGNS: Record<ConceptTextField, readonly SignKey[]> = {
  goals: ['leaf'],
  earlyExperience: ['wheel'],
  unmetNeeds: ['strokes'],
  triggers: ['ribbon'],
  copingStyles: ['yield'],
  modeTransitions: ['cluster'],
  currentProblems: ['pebbles'],
};
