import { Markup } from 'telegraf';
import {
  BOOKING_URL,
  CABINET_URL,
  DONATE_URL,
} from '../telegram/telegram.constants';

// Кнопки уведомлений — общие для core- и activity-шаблонов.
// Вынесено из notification.templates.ts (правило №10).
export const openDiaryButton = Markup.button.webApp(
  '📱 Открыть «Всё по схеме»',
  CABINET_URL,
);
/** «Итоги недели»: сайт открывает историю трекера на вкладке «Неделя». */
export const weekButton = Markup.button.webApp(
  '📊 Открыть итоги недели',
  `${CABINET_URL}?startapp=week`,
);
/** «Разобрать момент»: сразу «Что случилось», без трекера. */
export const caseButton = Markup.button.webApp(
  '🧩 Разобрать момент',
  `${CABINET_URL}?startapp=case`,
);
export const bookingButton = Markup.button.url(
  '📝 Записаться на сессию',
  BOOKING_URL,
);
export const donateButton = Markup.button.url(
  '💛 Поддержать проект',
  DONATE_URL,
);

export const snoozeButton = Markup.button.callback(
  '⏰ Через час',
  'snooze_reminder',
);
export const skipTodayButton = Markup.button.callback(
  'Сегодня не могу',
  'notify:skip',
);
export const pauseButton = Markup.button.callback('⏸ Пауза', 'notify:pause');
export const slowerButton = Markup.button.callback('🔕 Реже', 'notify:slower');
