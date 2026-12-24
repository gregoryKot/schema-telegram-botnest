// Провайдеры частей TherapyModule (№10): данные клиента и сервисы под ручками.
import { CardClaimsService } from './card-claims.service';
import { ClientPathService } from './client-path.service';
import { ConceptCaseworkService } from './concept-casework.service';
import { ConceptIndexService } from './concept-index.service';
import { FormerTaskService } from './former-task.service';
import { GuideMarksService } from './guide-marks.service';
import { TherapistRecordsService } from './therapist-records.service';

export const CASEWORK_PROVIDERS = [
  GuideMarksService,
  ConceptIndexService,
  CardClaimsService,
  ClientPathService,
  ConceptCaseworkService,
  FormerTaskService,
  TherapistRecordsService,
];
