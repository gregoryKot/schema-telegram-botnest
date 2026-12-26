// Провайдеры частей TherapyModule (№10): данные клиента и сервисы под ручками.
import { CardClaimsService } from './card-claims.service';
import { ClientPathService } from './client-path.service';
import { CONCEPT_PROVIDERS } from './casework.concept';
import { FormerTaskService } from './former-task.service';
import { GuideMarksService } from './guide-marks.service';
import { TherapistRecordsService } from './therapist-records.service';

export const CASEWORK_PROVIDERS = [
  GuideMarksService,
  ...CONCEPT_PROVIDERS,
  CardClaimsService,
  ClientPathService,
  FormerTaskService,
  TherapistRecordsService,
];
