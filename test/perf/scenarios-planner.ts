// Сценарий ночного планировщика: пакетные чтения на пачку людей полуночного
// обхода (src/notification/planner-chunk-reads.ts). Пачка — самые тяжёлые
// (история оценок, очередь) плюс соседи по id; каждый набор читается по разу.
import { BotAnalyticsService } from '../../src/bot/bot.analytics.service';
import { chunkReads } from '../../src/notification/planner-chunk-reads';
import type { PlannerReads } from '../../src/notification/planner-reads';
import { CHUNK_SIZE } from '../../src/telegram/telegram.midnight-chunks';
import type { Scenario } from './scenarios';

export const PLANNER_SCENARIOS: Scenario[] = [
  {
    name: 'midnight-planner-chunk',
    title: 'Полуночный обход: пакетные чтения одной пачки людей',
    run: async ({ prisma, heavyUserId, notifiedUserId }) => {
      const select = {
        id: true,
        notifyTimezone: true,
        notifyLocalHour: true,
      };
      const worst = [heavyUserId, notifiedUserId];
      const rest = await prisma.user.findMany({
        where: { id: { gte: heavyUserId, notIn: worst } },
        orderBy: { id: 'asc' },
        take: CHUNK_SIZE - worst.length,
        select,
      });
      const heavy = await prisma.user.findMany({
        where: { id: { in: worst } },
        select,
      });
      const users = [...heavy, ...rest].map((u) => ({ ...u, hasPush: true }));
      // Поштучный путь здесь — только дочитывание серии длиннее окна; любой
      // другой вызов значит, что пакет упал и замер мерил бы не тот запрос.
      const analytics = new BotAnalyticsService(prisma);
      const fail = () =>
        Promise.reject(
          new Error('midnight-planner-chunk: пакет не прочитался'),
        );
      const alone: PlannerReads = {
        currentStreak: (id, tz) => analytics.getConsecutiveDays(id, tz),
        lastReminderSentAt: fail,
        daysSinceLastFill: fail,
        fillDaysInLast: fail,
        hasPending: fail,
        totalDaysFilled: fail,
        hasMissedPlans: fail,
        lowStreakNeeds: fail,
      };
      const reads = chunkReads(prisma, users, new Date(), alone);
      const { id, notifyTimezone: tz } = users[0];
      const day = new Date().toISOString().slice(0, 10);
      // По одному: набор читается при первом обращении, как в обходе.
      await reads.lastReminderSentAt(id);
      await reads.daysSinceLastFill(id);
      await reads.fillDaysInLast(id, 7);
      await reads.currentStreak(id, tz);
      await reads.hasPending(id, 'welcome_back');
      await reads.totalDaysFilled(id);
      await reads.hasMissedPlans(id, day);
      await reads.lowStreakNeeds(id, tz);
    },
  },
];
