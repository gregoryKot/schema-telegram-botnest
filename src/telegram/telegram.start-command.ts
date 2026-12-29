import type { Logger } from '@nestjs/common';
import type { Telegraf, Context } from 'telegraf';
import type { BotService } from '../bot/bot.service';
import type { BotAnalyticsService } from '../bot/bot.analytics.service';
import type { AccountService } from '../bot/account.service';
import type { AnalyticsService } from '../analytics/analytics.service';
import type { AddressForm } from '../notification/address-form';
import type { TelegramLinkService } from './telegram.link.service';
import { parseSourceSlug } from './start-source';
import { readStartPayload } from './start-payload';
import { sendStartWelcome } from './telegram.start-welcome';
import {
  handlePairStart,
  PAIR_PREFIX,
  type PairStartDeps,
} from './telegram.pair-start';
import { isLoginPayload, loginClosedText } from './login-payload';
import { replySignin, SIGNIN_PAYLOAD } from './signin-payload';
import { isLinkPayload } from './link-payload';
import { CABINET_KEYBOARD } from './telegram.reply-helpers';

export interface StartCommandDeps {
  botService: BotService;
  analyticsService: BotAnalyticsService;
  accountService: AccountService;
  analyticsEvents: AnalyticsService;
  linkService: TelegramLinkService;
  form: (rawId: number | undefined) => Promise<AddressForm>;
  pairDeps: () => PairStartDeps;
}

/** /start: регистрация, атрибуция посева и разбор payload (привязка, пара). */
export function registerStartCommand(
  bot: Telegraf<Context>,
  logger: Logger,
  deps: StartCommandDeps,
) {
  bot.command('start', async (ctx) => {
    try {
      const rawId = ctx.from?.id;
      if (!rawId) return;
      // Канонический номер, не сырой telegramId: после слияния данные лежат
      // под веб-номером, по сырому registerUser завёл бы второй, пустой аккаунт.
      const userId = await deps.accountService.canonicalUserId(rawId);
      const existingSettings = await deps.botService.getUserSettings(userId);
      const isReturning = !!existingSettings;
      await deps.accountService.registerUser(userId, ctx.from?.first_name);
      const payload = readStartPayload(ctx);
      // Атрибуция посева (src_<slug>) — раз, при первом касании нового юзера,
      // ДО гейта согласия (видна конверсия в согласие); isReturning считан выше.
      const sourceSlug = parseSourceSlug(payload);
      if (sourceSlug && !isReturning) {
        void deps.analyticsEvents.track(userId, 'signup_source', {
          src: sourceSlug,
        });
      }
      // Прежняя ссылка «Войти через Telegram» (вход на сайт убран 2026-11):
      // говорим, куда идти, и продолжаем обычный /start с кнопкой приложения.
      if (isLoginPayload(payload)) {
        await ctx.reply(loginClosedText(await deps.form(rawId)));
      }
      // Кнопка «Открыть бота» с экрана входа: сразу шаг «добавить вход», без приветствия.
      if (payload === SIGNIN_PAYLOAD && isReturning) {
        await replySignin(ctx, await deps.form(rawId));
        return;
      }
      // Объединение идёт ДО гейта согласия: человек ждёт
      // подтверждения на другом экране, и упереться здесь в соглашение
      // значит оставить тот экран висеть.
      if (isLinkPayload(payload)) {
        await deps.linkService.handleStart(ctx, payload!, rawId);
        return;
      }
      if (payload?.startsWith(PAIR_PREFIX)) {
        await handlePairStart(deps.pairDeps(), ctx, payload, rawId, userId);
        return;
      }
      await sendStartWelcome(
        {
          botService: deps.botService,
          analyticsService: deps.analyticsService,
        },
        ctx,
        userId,
        existingSettings,
      );
    } catch (err) {
      logger.error('start command failed', err);
      await ctx
        .reply(
          'Что-то пошло не так. Кнопка ниже откроет «Всё по схеме» ещё раз.',
          CABINET_KEYBOARD,
        )
        .catch(() => null);
    }
  });
}
