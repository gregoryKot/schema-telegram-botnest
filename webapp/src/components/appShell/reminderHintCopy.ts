import type { Tr } from '../../../../shared/src/needs/types';
import { notifyUnreachableCopy, type NotifyChannel } from '../../../../shared/src/settings/notifyReach';
import type { PushDeviceState } from '../../push/pushState';
import { reminderTime } from './reminderHintRules';

export interface ReminderHintCopy {
  text: string;
  /** Напоминанию некуда прийти, а этот браузер умеет уведомления — предлагаем включить. */
  canEnable: boolean;
}

/**
 * Что обещает подсказка: напоминание дойдёт — говорим куда; не дойдёт — говорим почему
 * и что сделать. Обещать «напомню» без канала доставки нельзя: очередь снимет строку молча.
 */
export function reminderHintCopy(
  tr: Tr, hour: number, channel: NotifyChannel | null, push: PushDeviceState | null,
): ReminderHintCopy {
  const at = reminderTime(hour);
  const tail = 'Время и выключение — в настройках.';
  if (channel === 'telegram') return { text: `В ${at} напомню о дне в Telegram. ${tail}`, canEnable: false };
  if (channel === 'max') return { text: `В ${at} напомню о дне в MAX. ${tail}`, canEnable: false };
  if (channel === 'push' || push === 'on') return { text: `В ${at} напомню о дне уведомлением. ${tail}`, canEnable: false };
  const lead = `Напоминание в ${at} пока некуда прислать.`;
  if (push === 'off') {
    return {
      text: `${lead} ${tr('Включи уведомления — и оно придёт сюда.', 'Включите уведомления — и оно придёт сюда.')}`,
      canEnable: true,
    };
  }
  if (push === 'denied') {
    return {
      text: `${lead} ${tr(
        'Уведомления запрещены в настройках браузера: разреши их для schemehappens.ru или привяжи Telegram.',
        'Уведомления запрещены в настройках браузера: разрешите их для schemehappens.ru или привяжите Telegram.',
      )}`,
      canEnable: false,
    };
  }
  if (push === 'ios-install') {
    return { text: `${lead} На iPhone и iPad уведомления приходят только в приложение с экрана «Домой»: в меню «Поделиться» браузера — «На экран „Домой“».`, canEnable: false };
  }
  return { text: `${lead} ${notifyUnreachableCopy(tr, false).text}`, canEnable: false };
}
