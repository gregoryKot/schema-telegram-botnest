// Строка очереди → веб-пуш (src/push/). Исходы (все проверки — до этого шага):
//   sent    → markSent;
//   unknown → markSent (повтор дал бы дубль) и в строку лога про этот исход;
//   failed  → строка остаётся на следующий тик (retry); после MAX_REJECTS неудач
//             подряд снимается (cancelOne — не «отправлено»: каденс считает
//             только реально ушедшие), счётчик тот же, что у отказов Telegram;
//   gone    → подписок нет: тут же в Telegram или «некому доставить»; строка
//             с payload.via=push снимается.
// markUserBlocked отсюда не зовётся: человек бота не блокировал.
import type { DueNotification } from '../notification/notification.service';
import type { SendSettings } from '../bot/send-settings';
import { pinnedChannel } from '../bot/notify-channel.pinned';
import { toPushPayload } from '../push/push-payload';
import type { QueueDeps } from './telegram.schedule-queue';
import { renderForQueue } from './telegram.schedule-queue.render';
import { MAX_REJECTS } from './telegram.schedule-queue.rejects';
import type { QueueTick } from './telegram.schedule-queue.tally';

/** done — строка решена; telegram — слать в Telegram; max — в MAX; stop — бюджет вышел;
 * retry — не ушло, повтор на следующем тике (захват отпускает очередь). */
export type RowStep = 'done' | 'telegram' | 'max' | 'stop' | 'retry';

export async function sendRowByPush(
  deps: QueueDeps,
  notif: DueNotification,
  s: SendSettings,
  tick: QueueTick,
  left: number,
  seen: { unknown: number[]; transient: number },
): Promise<RowStep> {
  const { push, notificationService, logger } = deps;
  if (!push) return 'telegram';
  if (!tick.hasTime(left)) return 'stop';
  const msg = await renderForQueue(deps, notif, s.form, 'push');
  if (!msg) return 'done';
  const payload = toPushPayload(notif.type, msg.text, msg.extra?.reply_markup);
  const outcome = await push.sendToUser(notif.userId, payload);
  // Строка закреплена за push (payload.via): у других каналов свои строки.
  if (outcome === 'gone' && pinnedChannel(notif.payload) !== 'push')
    return 'telegram';
  if (outcome === 'gone') await notificationService.cancelOne(notif.id);
  else if (outcome === 'sent') {
    await notificationService.markSent(notif.id);
    tick.notePushed();
  } else if (outcome === 'unknown') {
    await notificationService.markSent(notif.id);
    seen.unknown.push(notif.id);
  } else {
    seen.transient++;
    if (!deps.rejects.strike(notif.id)) return 'retry';
    await notificationService.cancelOne(notif.id);
    logger.warn(
      `Notification id=${notif.id}: уведомление в приложение не принято ${MAX_REJECTS} раза подряд — снято`,
    );
  }
  return 'done';
}
