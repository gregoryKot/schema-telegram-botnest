// Сценарии кабинета терапевта сверх scenarios-therapy.ts (правило №10).
import { ConceptIndexService } from '../../src/therapy/concept-index.service';
import { PATH_SCENARIOS } from './scenarios-path';
import type { Scenario } from './scenarios';

export const EXTRA_SCENARIOS: Scenario[] = [
  {
    name: 'concept-index',
    title: 'Режимы и схемы случая по клиентам (GET /api/therapy/concept-index)',
    // Активные связи терапевта + строки концептуализации по (therapistId, clientId in …).
    run: ({ prisma, therapistId }) =>
      new ConceptIndexService(prisma).index(therapistId),
  },
  ...PATH_SCENARIOS,
];
