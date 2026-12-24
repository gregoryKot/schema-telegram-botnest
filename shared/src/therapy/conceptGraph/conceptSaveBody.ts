// Поля концептуализации, из которых собирается сохранение (conceptPatch.ts); структурный тип.
import type { ConceptModeLink, ConceptSchemaLink } from '../../apiTypes';

export interface ConceptSaveSource {
  schemaIds?: string[];
  modeIds?: string[];
  concernIds?: string[];
  earlyExperience?: string | null;
  unmetNeeds?: string | null;
  triggers?: string | null;
  copingStyles?: string | null;
  goals?: string | null;
  currentProblems?: string | null;
  modeTransitions?: string | null;
  modeLinks?: ConceptModeLink[];
  schemaLinks?: ConceptSchemaLink[];
}
