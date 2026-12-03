// Тексты и кнопка согласия на рекламу: экран /settings и рассылка.
import { Markup } from 'telegraf';

export const ADS_TOGGLE = 'settings:toggle_ads';
export const ADS_OFF_COMMAND = 'ads_off';

/** Пометка и способ отказа — в каждой рекламной рассылке. */
export function adsBroadcastText(text: string): string {
  return `Реклама\n\n${text}\n\nОтказаться от рекламных сообщений: /${ADS_OFF_COMMAND}`;
}

export function adsSettingsLine(on: boolean): string {
  return `Рекламные сообщения: ${on ? 'согласие дано' : 'не приходят'}`;
}

export function adsSettingsButton(on: boolean) {
  return Markup.button.callback(
    on ? '📣 Отказаться от рекламы' : '📣 Получать рекламные сообщения',
    ADS_TOGGLE,
  );
}
