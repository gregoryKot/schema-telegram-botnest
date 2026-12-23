// Чтения ночного планировщика по одному человеку. Пакетная реализация того же
// интерфейса для полуночного обхода — planner-chunk-reads.ts.
import type { NeedId } from '../bot/bot.service';
import type { BotAnalyticsService } from '../bot/bot.analytics.service';
import type { PracticesService } from '../bot/practices.service';
import type { NotificationService } from './notification.service';
import type { NotificationType } from './notification.types';

/** Чтения движка частоты (notification.cadence.service.ts). */
export interface CadenceReads {
  lastReminderSentAt(userId: bigint): Promise<Date | null>;
  daysSinceLastFill(userId: bigint, tz?: string): Promise<number>;
  fillDaysInLast(userId: bigint, days: number): Promise<number>;
}

export interface PlannerReads extends CadenceReads {
  currentStreak(userId: bigint, tz: string): Promise<number>;
  hasPending(userId: bigint, type: NotificationType): Promise<boolean>;
  totalDaysFilled(userId: bigint): Promise<number>;
  hasMissedPlans(userId: bigint, day: string): Promise<boolean>;
  lowStreakNeeds(userId: bigint, tz: string): Promise<NeedId[]>;
}

/** Что пакетному чтению нужно знать о людях пачки заранее. */
export interface ChunkUser {
  id: bigint;
  notifyTimezone: string;
  notifyLocalHour: number;
  hasPush?: boolean;
}

/** Инсайт: ниже этой оценки столько дней подряд. */
export const LOW_NEED = { threshold: 5, days: 3 } as const;

export function liveCadenceReads(
  notifications: NotificationService,
  analytics: BotAnalyticsService,
): CadenceReads {
  return {
    lastReminderSentAt: (id) => notifications.lastSentAt(id, 'reminder'),
    // Без пояса — метрика берёт его из строки User сама.
    daysSinceLastFill: (id, tz) =>
      tz === undefined
        ? analytics.getDaysSinceLastFill(id)
        : analytics.getDaysSinceLastFill(id, tz),
    fillDaysInLast: (id, days) => analytics.getFillDaysInLast(id, days),
  };
}

export function liveReads(
  notifications: NotificationService,
  analytics: BotAnalyticsService,
  practices: PracticesService,
): PlannerReads {
  return {
    ...liveCadenceReads(notifications, analytics),
    currentStreak: (id, tz) => analytics.getConsecutiveDays(id, tz),
    hasPending: (id, type) => notifications.hasPending(id, type),
    totalDaysFilled: (id) => analytics.getTotalDaysFilled(id),
    hasMissedPlans: async (id, day) =>
      (await practices.getMissedPlans(id, day)).length > 0,
    lowStreakNeeds: (id, tz) =>
      analytics.getLowStreakNeeds(id, LOW_NEED.threshold, LOW_NEED.days, tz),
  };
}
