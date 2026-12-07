// Сценарий пути клиента — к scenarios-therapy.ts (правило №10). Синтетика —
// seed-path.ts; худший случай — клиент с самой длинной историей.
import { BotClientOverviewService } from '../../src/bot/bot.client-overview.service';
import { findClientPath } from '../../src/therapy/client-path';
import { TherapyPathService } from '../../src/therapy/therapy-path.service';
import { TherapyRelationsService } from '../../src/therapy/therapy-relations.service';
import type { Scenario } from './scenarios';

export const PATH_SCENARIOS: Scenario[] = [
  {
    name: 'therapist-path',
    title: 'Путь клиента (GET /api/therapy/path/:clientId)',
    // Путь пары по (therapistId, clientId) и его фазы по (pathId, position).
    run: async ({ prisma, therapistId, heavyClientId }) => {
      const path = await new TherapyPathService(
        prisma,
        new TherapyRelationsService(
          prisma,
          new BotClientOverviewService(prisma),
        ),
      ).get(therapistId, heavyClientId);
      if (!path || path.phases.length < 8) {
        throw new Error('therapist-path: у пары нет пути с фазами');
      }
      return path;
    },
  },
  {
    name: 'client-path',
    title: 'Путь терапии у клиента (GET /api/therapy/my-path)',
    // Связь клиента, путь пары по (therapistId, clientId) и фазы по (pathId, position).
    run: async ({ prisma, heavyClientId }) => {
      const view = await findClientPath(prisma, heavyClientId);
      if (!view || view.phases.length < 8) {
        throw new Error('client-path: клиенту не показан путь с фазами');
      }
      return view;
    },
  },
];
