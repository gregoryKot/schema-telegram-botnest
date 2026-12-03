// Строка очереди → личное сообщение в MAX (src/notification/max-direct.ts).
// Третий канал: сюда приходит строка, только если нет ни подписки на
// уведомления в приложении, ни Telegram (одно сообщение на человека).
// Пауза, бюджет и тихие часы уже проверены (holdBeforeSend).
//
// В MAX уходят только типы из MAX_TYPES: шаблоны остальных собраны под
// кнопки Telegram, расширение — строкой здесь. Текст — вариант Telegram
// (без названий режимов и потребностей), кнопок нет. Исходы:
//   нет адреса/канала/тип не наш → «некому доставить»;
//   ушло   → markSent;
//   ошибка → строка на следующий тик; после MAX_REJECTS подряд — снята.
// markUserBlocked отсюда не зовётся: он про бота Telegram.
import type { DueNotification } from '../notification/notification.service';
import type { NotificationType } from '../notification/notification.types';
import { describeHttpError } from '../channel/channel-http';
import type { SendSettings } from '../bot/send-settings';
import type { QueueDeps } from './telegram.schedule-queue';
import type { NoAddressRows } from './telegram.schedule-queue.nowhere';
import type { RowStep } from './telegram.schedule-queue.push';
import { renderForQueue } from './telegram.schedule-queue.render';
import { MAX_REJECTS } from './telegram.schedule-queue.rejects';
import type { QueueTick } from './telegram.schedule-queue.tally';

export const MAX_TYPES: readonly NotificationType[] = ['weekly_repeat'];

export async function sendRowByMax(
  deps: QueueDeps,
  notif: DueNotification,
  s: SendSettings,
  tick: QueueTick,
  left: number,
  nowhere: NoAddressRows,
): Promise<RowStep> {
  const { max, notificationService, logger } = deps;
  const type = notif.type as NotificationType;
  if (!max || !s.maxUserId || !MAX_TYPES.includes(type)) {
    await nowhere.cancel(notif);
    return 'done';
  }
  if (!tick.hasTime(left)) return 'stop';
  const msg = await renderForQueue(deps, notif, s.form);
  if (!msg) return 'done';
  try {
    await max(s.maxUserId, msg.text);
  } catch (err: unknown) {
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
