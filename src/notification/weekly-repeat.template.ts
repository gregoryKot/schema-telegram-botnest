import { Markup } from 'telegraf';
import { CABINET_URL } from '../telegram/telegram.constants';
import { MODE_NAMES } from './mode-names';
import { NEED_NAMES } from '../bot/need-names';
import { pluralDays } from './notification.templates.soft';
import type { NotificationTemplate } from './notification.templates';
import { plural } from '../bot/plural';
import { caseButton, weekButton } from './notification.buttons';

// «Повторы недели». Payload — только {kind, key, count}: ключи, не текст.
// В Telegram названия режимов и потребностей не уходят (РКН, #1135) — только факт
// и кнопка; в приложении (push) текст с названием.
const selfMapButton = Markup.button.webApp(
  '🗺 Открыть «Мою карту»',
  `${CABINET_URL}?startapp=selfmap`,
);

const pluralTimes = (n: number) => plural(n, 'раз', 'раза', 'раз');

function pushText(p: Record<string, unknown>): string | null {
  const count = Number(p.count);
  if (!Number.isInteger(count) || count < 2) return null;
  if (p.kind === 'mode' && typeof p.key === 'string' && MODE_NAMES[p.key]) {
    return `За неделю чаще всего возвращался режим «${MODE_NAMES[p.key]}» — ${count} ${pluralTimes(count)}. Подробнее на «Моей карте».`;
  }
  if (p.kind === 'need' && typeof p.key === 'string' && NEED_NAMES[p.key]) {
    return `Чаще всего проседала потребность «${NEED_NAMES[p.key]}» — ${count} ${pluralDays(count)}. Подробнее в итогах недели.`;
  }
  return null;
}

export function renderWeeklyRepeat(
  payload: Record<string, unknown> | undefined,
  channel: 'push' | 'telegram',
): NotificationTemplate {
  const named = channel === 'push' && payload ? pushText(payload) : null;
  // Потребности живут в итогах недели, режимы — на «Моей карте»; названий в Telegram нет.
  const need = payload?.kind === 'need';
  const where = need ? 'в итогах недели' : 'на «Моей карте»';
  return {
    text:
      named ?? `За неделю в записях что-то повторилось — это видно ${where}.`,
    keyboard: Markup.inlineKeyboard(
      need ? [[weekButton], [caseButton]] : [[selfMapButton]],
    ),
  };
}
