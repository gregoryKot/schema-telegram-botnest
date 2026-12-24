// Части TherapyModule (№10): ручки над данными клиента — холст, схема случая, отметки, сводка.
import { ConceptAppendController } from './concept-append.controller';
import { ClientConceptController } from './client-concept.controller';
import { GuideMarksController } from './guide-marks.controller';
import { ConceptIndexController } from './concept-index.controller';
import { FormerTaskController } from './former-task.controller';
export const CASEWORK_CONTROLLERS = [
  ConceptAppendController,
  ClientConceptController,
  GuideMarksController,
  ConceptIndexController,
  FormerTaskController,
];
export { CASEWORK_PROVIDERS } from './casework.providers';
