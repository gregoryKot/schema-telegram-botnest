import type { Logger } from '@nestjs/common';
import { Telegraf, Context, Markup } from 'telegraf';
import { failCallback } from './callback-failure';
import { openDiaryButton } from '../notification/notification.buttons';
import {
  snoozeReminder,
  snoozeFailText,
  type SnoozeDeps,
} from './telegram.snooze';

/** Кнопки под напоминаниями: «отложить» и старые «Сделано / Не получилось». */
export function registerReminderActions(
  bot: Telegraf<Context>,
  logger: Logger,
  deps: { snoozeDeps: () => SnoozeDeps },
) {
  bot.action('snooze_reminder', async (ctx) => {
    try {
      await ctx.answerCbQuery(); // без текста: итог — время в сообщении
      const rawId = ctx.from?.id;
      if (rawId) await snoozeReminder(deps.snoozeDeps(), ctx, rawId);
      else await ctx.editMessageReplyMarkup(undefined).catch(() => null);
    } catch (err) {
      logger.error('snooze_reminder action failed', err);
      await ctx.reply(snoozeFailText(err)).catch(() => null);
    }
  });

  // Кнопки «Сделано / Не получилось» (plan_done:<id>, plan_skip:<id>) из старых
  // сообщений: ответ о практике через Telegram больше не принимаем — отметка
  // в приложении (РКН, #1135).
  bot.action(/^plan_(done|skip):(\d+)$/, async (ctx) => {
    try {
      await ctx.answerCbQuery('Отметить можно в приложении');
      await ctx
        .editMessageReplyMarkup(
          Markup.inlineKeyboard([[openDiaryButton]]).reply_markup,
        )
        .catch(() => null);
    } catch (err) {
      await failCallback(logger, ctx, 'plan checkin', err);
    }
  });
}
