// Части TherapyModule (№10): ручки над данными клиента — отметки, сводка, бывшие клиенты и задания.
import { FormerClientsController } from './former-clients.controller';
import { GuideMarksController } from './guide-marks.controller';
import { ConceptIndexController } from './concept-index.controller';
import { FormerTaskController } from './former-task.controller';
export const CASEWORK_CONTROLLERS = [
  FormerClientsController,
  GuideMarksController,
  ConceptIndexController,
  FormerTaskController,
];
export { CASEWORK_PROVIDERS } from './casework.providers';
