// Части TherapyModule (№10): ручки над данными клиента — холст, схема случая, отметки, сводка.
import { ConceptAppendController } from './concept-append.controller';
import { ClientConceptController } from './client-concept.controller';
import { GuideMarksController } from './guide-marks.controller';
import { GuideMarksService } from './guide-marks.service';
import { ConceptIndexController } from './concept-index.controller';
import { FormerTaskController } from './former-task.controller';
import { ConceptIndexService } from './concept-index.service';
export const CASEWORK_CONTROLLERS = [
  ConceptAppendController,
  ClientConceptController,
  GuideMarksController,
  ConceptIndexController,
  FormerTaskController,
];
export const CASEWORK_PROVIDERS = [GuideMarksService, ConceptIndexService];
