import { isTelegramContext, telegramWebApp } from '../../../shared/src/host/telegram';

type TgColors = {
  isVersionAtLeast?(version: string): boolean;
  setHeaderColor?(color: string): void;
  setBackgroundColor?(color: string): void;
  setBottomBarColor?(color: string): void;
};

/** Рамка вокруг страницы в её цвет: все meta theme-color (браузер берёт первую
 *  подходящую по media, а не нашу последнюю) и шапка, фон, нижняя полоса Telegram. */
export function paintChromeColor(color: string): void {
  if (!color) return; // CSS ещё не загружен
  document.querySelectorAll('meta[name="theme-color"]').forEach((m) => m.setAttribute('content', color));
  if (!isTelegramContext()) return;
  const tg = telegramWebApp() as TgColors | undefined;
  // Клиенты до Bot API 6.9 бросают на hex в шапке; фон и полоса сами молча пропускают.
  if (tg?.isVersionAtLeast?.('6.9')) tg.setHeaderColor?.(color);
  tg?.setBackgroundColor?.(color);
  tg?.setBottomBarColor?.(color);
}
