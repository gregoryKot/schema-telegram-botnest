// Тексты и кнопка согласия на рекламу: экран /settings и рассылка.
import { Markup } from 'telegraf';

export const ADS_TOGGLE = 'settings:toggle_ads';
export const ADS_OFF_COMMAND = 'ads_off';

export function adsSettingsLine(on: boolean): string {
  return `Рекламные сообщения: ${on ? 'согласие дано' : 'не приходят'}`;
}

export function adsSettingsButton(on: boolean) {
  return Markup.button.callback(
    on ? '📣 Отказаться от рекламы' : '📣 Получать рекламные сообщения',
    ADS_TOGGLE,
  );
}
