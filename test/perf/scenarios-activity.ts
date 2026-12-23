// Серия дней (профиль, инсайты, напоминания) и задания клиента у терапевта —
// горячие пути поверх scenarios.ts (правило №10).
import { ActivityStreakMetrics } from '../../src/bot/bot.activity-streak';
import { RatingHistoryMetrics } from '../../src/bot/bot.rating-history';
import { BotClientOverviewService } from '../../src/bot/bot.client-overview.service';
import { NotificationService } from '../../src/notification/notification.service';
import { TherapyRelationsService } from '../../src/therapy/therapy-relations.service';
import { TherapyTasksService } from '../../src/therapy/therapy-tasks.service';
import { TherapyTasksViewService } from '../../src/therapy/therapy-tasks-view.service';
import { PATH_SCENARIOS } from './scenarios-path';
import type { Scenario } from './scenarios';

const ACTIVITY_SCENARIOS: Scenario[] = [
  {
    name: 'activity-streak',
    title: 'Серия дней самого активного: окно, вся история и счётчик дней',
    run: async ({ prisma, heavyUserId }) => {
      const streak = new ActivityStreakMetrics(prisma);
      const [current, data, days] = await Promise.all([
        streak.getCurrentStreak(heavyUserId),
        streak.getStreakData(heavyUserId),
        new RatingHistoryMetrics(prisma).getTotalDaysFilled(heavyUserId),
      ]);
      if (data.totalDays < 100 || days < 100) {
        throw new Error('activity-streak: у тяжёлого юзера нет истории');
      }
      return current;
    },
  },
  {
    name: 'therapist-client-tasks',
    title: 'Задания клиента у терапевта (GET /api/therapy/tasks/:clientId)',
    run: async ({ prisma, therapistId, heavyClientId }) => {
      const tasks = await new TherapyTasksViewService(
        prisma,
        new TherapyTasksService(prisma, new NotificationService(prisma)),
        new TherapyRelationsService(
          prisma,
          new BotClientOverviewService(prisma),
        ),
      ).getTasksForClient(therapistId, heavyClientId);
      if (!tasks?.length) {
        throw new Error('therapist-client-tasks: у пары нет заданий');
      }
      return tasks;
    },
  },
];

export const PATH_AND_ACTIVITY_SCENARIOS: Scenario[] = [
  ...PATH_SCENARIOS,
  ...ACTIVITY_SCENARIOS,
];
