// Части TherapyModule (№10): ручки над данными клиента — холст, схема случая, отметки, сводка.
import { CONCEPT_CONTROLLERS } from './casework.concept';
import { GuideMarksController } from './guide-marks.controller';
import { ConceptIndexController } from './concept-index.controller';
import { FormerTaskController } from './former-task.controller';
export const CASEWORK_CONTROLLERS = [
  ...CONCEPT_CONTROLLERS,
  GuideMarksController,
  ConceptIndexController,
  FormerTaskController,
];
export { CASEWORK_PROVIDERS } from './casework.providers';
