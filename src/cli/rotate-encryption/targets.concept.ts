// Вынесено из targets.ts (правило №10): обе концептуализации случая.
import type { RotationTarget } from './targets';

export const CONCEPT_TARGETS: RotationTarget[] = [
  {
    name: 'clientConceptualization',
    // history — вложенные снапшоты: rotate-history.ts (общий цикл — только строки).
    fields: [
      'earlyExperience',
      'unmetNeeds',
      'triggers',
      'copingStyles',
      'goals',
      'currentProblems',
      'modeTransitions',
      'schemaIds',
      'modeIds',
      'concernIds',
      'modeMapNodes',
      'modeMapEdges',
      'modeLinks',
      'schemaLinks',
      'needLinks',
    ],
  },
  { name: 'fullConcept', fields: ['data'] },
];
