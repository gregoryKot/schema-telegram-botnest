// Что очередь проверяет перед отправкой, кроме адреса: пауза, дневной бюджет,
// тихие часы. Вынесено из telegram.schedule-queue.ts (правило №10).
//
// R5 (аудит 2026-11): `pair_activity` ставится заполнением трекера напарника,
// мимо планировщика, и до этого очередь отправляла его на паузе и вторым
// проактивным за день. Пауза снимает любое проактивное (так обещает
// cancelProactive: поставленное уже после начала паузы — тоже), бюджет —
// парное (notification.budget.ts): остальные проактивные выбирает сам
// планировщик, одно на день, а «⏰ Напомню через час» законно идёт вторым.
import {
  PROACTIVE_TYPES,
  QUIET_EXEMPT_TYPES,
  type DueNotification,
  type NotificationService,
  type NotificationType,
} from '../notification/notification.service';
import type { SendSettings } from '../bot/account.service';
import { proactiveBudgetSpent } from '../notification/notification.budget';
import { THERAPIST_TASK_NOTIFY_TYPES } from '../notification/therapist-task-live';
import { isQuietHours, nextQuietEnd } from '../notification/notification.time';

const REMINDER_TYPES: NotificationType[] = [
  'practice_reminder',
  'pre_reminder',
];

type GateService = Pick<
  NotificationService,
  'cancelOne' | 'defer' | 'countProactiveInDay' | 'isTherapistTaskLive'
>;

/** true — строка снята или перенесена, отправлять её сейчас не нужно. */
export async function holdBeforeSend(
  notifications: GateService,
  notif: DueNotification,
  s: SendSettings,
  now = new Date(),
): Promise<boolean> {
  const type = notif.type as NotificationType;
  // Связь могла порваться (или задание удалили), пока строка ждала утра.
  if (
    THERAPIST_TASK_NOTIFY_TYPES.includes(type) &&
    !(await notifications.isTherapistTaskLive(notif.userId, notif.payload))
  ) {
    await notifications.cancelOne(notif.id);
    return true;
  }
  // Выключили «Напоминания» — стоящее в очереди напоминание о практике и
  // отложенное «через час» не уходят (план и «Отложить» ставят их мимо планировщика).
  if (REMINDER_TYPES.includes(type) && !s.remindersOn) {
    await notifications.cancelOne(notif.id);
    return true;
  }
  if (PROACTIVE_TYPES.includes(type)) {
    const paused = !!s.pausedUntil && s.pausedUntil > now;
    const overBudget =
      type === 'pair_activity' &&
      (await proactiveBudgetSpent(
        notifications,
        notif.userId,
        s.tz,
        now,
        notif.id,
      ));
    if (paused || overBudget) {
      await notifications.cancelOne(notif.id);
      return true;
    }
  }
  // Тихие часы: проактивные придерживаем до утра. Покрывает и catch-up после
  // даунтайма — уведомление за 21:00 не улетит в 3 ночи.
  if (
    !QUIET_EXEMPT_TYPES.includes(type) &&
    isQuietHours(s.tz, s.start, s.end, now)
  ) {
    await notifications.defer(notif.id, nextQuietEnd(s.tz, s.end, now));
    return true;
  }
  return false;
}
