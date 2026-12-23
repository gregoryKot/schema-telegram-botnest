// Строка очереди → личное сообщение в MAX (src/notification/max-direct.ts),
// третий канал (без push и Telegram или payload.via). Любой тип; текст Telegram,
// кнопки-ссылки — адресом (max-text.ts), кнопки-действия отброшены. Исходы:
//   нет адреса → «некому доставить»; ушло или нет ответа (дубль) → markSent;
//   ошибка → повтор, после MAX_REJECTS подряд снята; markUserBlocked не зовём.
import type { DueNotification } from '../notification/notification.service';
import { toMaxText } from '../notification/max-text';
import { describeHttpError } from '../channel/channel-http';
import { isUnansweredFailure } from '../channel/unanswered-failure';
import type { SendSettings } from '../bot/send-settings';
import type { QueueDeps } from './telegram.schedule-queue';
import type { NoAddressRows } from './telegram.schedule-queue.nowhere';
import type { RowStep } from './telegram.schedule-queue.push';
import { renderForQueue } from './telegram.schedule-queue.render';
import { MAX_REJECTS } from './telegram.schedule-queue.rejects';
import type { QueueTick } from './telegram.schedule-queue.tally';

export async function sendRowByMax(
  deps: QueueDeps,
  notif: DueNotification,
  s: SendSettings,
  tick: QueueTick,
  left: number,
  nowhere: NoAddressRows,
  seen: { unknown: number[] },
): Promise<RowStep> {
  const { max, notificationService, logger } = deps;
  if (!max || !s.maxUserId) {
    await nowhere.cancel(notif);
    return 'done';
  }
  if (!tick.hasTime(left)) return 'stop';
  const msg = await renderForQueue(deps, notif, s.form);
  if (!msg) return 'done';
  try {
    await max(s.maxUserId, toMaxText(msg.text, msg.extra?.reply_markup));
  } catch (err: unknown) {
    if (isUnansweredFailure(err)) {
      await notificationService.markSent(notif.id);
      seen.unknown.push(notif.id);
      return 'done';
    }
    if (!deps.rejects.strike(notif.id)) {
      logger.warn(
        `Notification id=${notif.id}: MAX не принял — ${describeHttpError(err)}`,
      );
      return 'retry';
    }
    await notificationService.cancelOne(notif.id);
    logger.warn(
      `Notification id=${notif.id}: MAX не принял ${MAX_REJECTS} раза подряд — снято`,
    );
    return 'done';
  }
  await notificationService.markSent(notif.id);
  tick.tally.sent++;
  return 'done';
}
