// Свободный текст боту в Telegram (правило №7): что ответить, решает общий
// src/free-text/free-text-reply.ts, здесь — только проводка Telegraf.
import { Markup, type Context, type Telegraf } from 'telegraf';
import type { Logger } from '@nestjs/common';
import type { BotService } from '../bot/bot.service';
import { resolveForm } from './telegram.reply-helpers';
import type { AccountService } from '../bot/account.service';
import type { AnalyticsService } from '../analytics/analytics.service';
import { openDiaryButton } from '../notification/notification.buttons';
import { PointerWindow, replyToFreeText } from '../free-text/free-text-reply';

const POINTER_TEXT =
  'Бот переписку не ведёт. Дневники и практики живут в приложении, кнопка ниже откроет его.';

interface RegisterDeps {
  accountService: AccountService;
  botService: BotService;
  analytics: Pick<AnalyticsService, 'track'>;
}

/** Вешает обработчик text (после команд); команды и не-текст отдаёт дальше. */
export function registerFreeText(
  bot: Telegraf<Context>,
  logger: Logger,
  deps: RegisterDeps,
): void {
  const pointers = new PointerWindow<number>();
  bot.on('text', async (ctx, next) => {
    try {
      const text = ctx.message?.text;
      const rawId = ctx.from?.id;
      if (!text || !rawId || text.startsWith('/')) return await next();
      await replyToFreeText(
        {
          form: (id) => resolveForm(deps.accountService, deps.botService, id),
          sendCrisisCard: (card) => ctx.reply(card).then(() => true),
          sendPointer: () =>
            ctx.reply(POINTER_TEXT, Markup.inlineKeyboard([[openDiaryButton]])),
          trackCrisis: async (id) => {
            const userId = await deps.accountService.canonicalUserId(id);
            await deps.analytics.track(userId, 'crisis_card_shown', {
              surface: 'bot',
            });
          },
          pointers,
        },
        rawId,
        text,
      );
    } catch (err) {
      // Текст сообщения в лог не идёт: только ошибка.
      logger.error('free text handler failed', err);
    }
  });
}
