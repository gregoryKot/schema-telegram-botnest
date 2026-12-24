import type { Logger } from '@nestjs/common';
import type { Telegraf, Context } from 'telegraf';
import type { BotService } from '../bot/bot.service';
import type { AccountService } from '../bot/account.service';
import type { AddressForm } from '../notification/address-form';
import {
  ADDRESS_PROMPT,
  addressAckWelcome,
  CONSENT_TEXT,
  WELCOME_TEXT,
} from './telegram.consent-text';
import {
  buildAddressKeyboard,
  buildConsentKeyboard,
  buildWelcomeKeyboard,
} from './telegram.keyboards';
import { acceptRetryText } from './telegram.reply-helpers';
import { resumePendingPair } from './telegram.pair-resume';
import type { PairStartDeps } from './telegram.pair-start';

export interface ConsentActionDeps {
  botService: BotService;
  accountService: AccountService;
  pairDeps: () => PairStartDeps;
}

/** Кнопки онбординга: cancel, назад к приветствию, согласие на ПДн, форма обращения. */
export function registerConsentActions(
  bot: Telegraf<Context>,
  logger: Logger,
  deps: ConsentActionDeps,
) {
  bot.action('cancel', async (ctx) => {
    try {
      await ctx.answerCbQuery();
      await ctx.deleteMessage();
    } catch (err) {
      logger.error('cancel action failed', err);
    }
  });

  bot.action('back:welcome', async (ctx) => {
    try {
      await ctx.answerCbQuery();
      try {
        await ctx.editMessageText(WELCOME_TEXT, buildWelcomeKeyboard());
      } catch {
        await ctx.reply(WELCOME_TEXT, buildWelcomeKeyboard());
      }
    } catch (err) {
      logger.error('back:welcome action failed', err);
    }
  });

  // Шаг после согласия на ПДн: 18+ и форма обращения. Согласия кнопка не
  // даёт — без него (легаси-экран «Принять — на ты») снова экран согласия.
  bot.action(/^accept:(ty|vy)$/, async (ctx) => {
    try {
      await ctx.answerCbQuery(); // без текста: итог — приветствие ниже
      const rawId = ctx.from?.id;
      if (!rawId) return;
      const form = (ctx.match as RegExpMatchArray)[1] as AddressForm;
      const userId = await deps.accountService.canonicalUserId(rawId);
      if (!(await deps.botService.hasAcceptedDisclaimer(userId))) {
        const kb = buildConsentKeyboard();
        await ctx
          .editMessageText(CONSENT_TEXT, kb)
          .catch(() => ctx.reply(CONSENT_TEXT, kb));
        return;
      }
      await deps.botService.updateUserSettings(userId, {
        addressForm: form,
      });
      if (await resumePendingPair(deps.pairDeps(), ctx, rawId)) return;
      const text = addressAckWelcome(form);
      try {
        await ctx.editMessageText(text, buildWelcomeKeyboard());
      } catch {
        await ctx.reply(text, buildWelcomeKeyboard());
      }
    } catch (err) {
      logger.error('accept action failed', err);
      // Форма — из callback_data (ctx.match вне try); новым сообщением: кнопки целы.
      const form = (ctx.match as RegExpMatchArray | undefined)?.[1] as
        AddressForm | undefined;
      await ctx.reply(acceptRetryText(form)).catch(() => null);
    }
  });

  // Согласие на ПДн — отдельная кнопка (ч. 1 ст. 9 152-ФЗ); accept_consent —
  // легаси старых сообщений. Пару подхватит accept:(ty|vy) после 18+ и формы.
  bot.action(/^(consent:accept|accept_consent)$/, async (ctx) => {
    try {
      await ctx.answerCbQuery(); // без текста: итог — следующий шаг ниже
      const rawId = ctx.from?.id;
      if (rawId) {
        const userId = await deps.accountService.canonicalUserId(rawId);
        await deps.botService.acceptDisclaimer(userId);
      }
      const kb = buildAddressKeyboard('accept');
      try {
        await ctx.editMessageText(ADDRESS_PROMPT, kb);
      } catch {
        await ctx.reply(ADDRESS_PROMPT, kb);
      }
    } catch (err) {
      logger.error('consent:accept action failed', err);
      // Форма ещё не выбрана — «ты», как весь флоу до выбора; кнопка остаётся.
      await ctx.reply(acceptRetryText()).catch(() => null);
    }
  });
}
