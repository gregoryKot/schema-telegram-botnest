import type { Logger } from '@nestjs/common';
import type { Telegraf, Context } from 'telegraf';
import { DONATE_URL } from './telegram.constants';
import { t, AddressForm } from '../notification/address-form';

// Запасные ответы команд на сбой: без кнопки и без формы обращения из БД.
const DONATE_FALLBACK = `💛 <b>Поддержать SchemeHappens</b>\n\n${DONATE_URL}`;
const THERAPIST_FALLBACK =
  '🩺 Заявка на роль психолога подаётся в приложении «Всё по схеме»: Настройки → «Стать специалистом» → «Я психолог — подать заявку».';

/** Команды-справки без записи в БД: ping, subscribe, donate, therapist, about. */
export function registerInfoCommands(
  bot: Telegraf<Context>,
  logger: Logger,
  deps: { form: (rawId: number | undefined) => Promise<AddressForm> },
) {
  bot.command('ping', async (ctx) => {
    try {
      await ctx.reply('OK');
    } catch (err) {
      logger.error('ping command failed', err);
      // Весь ответ — этот reply: повтор доходит чаще, чем молчание.
      await ctx.reply('OK').catch(() => null);
    }
  });

  // Подписка скрыта до запуска рекуррентов Robokassa: пока только разовый донат.
  bot.command('subscribe', async (ctx) => {
    try {
      await ctx.reply(
        '💛 <b>Поддержать SchemeHappens</b>\n\n' +
          'Приложение бесплатное. Если оно полезно — можно поддержать проект разовым донатом.',
        {
          parse_mode: 'HTML',
          reply_markup: {
            inline_keyboard: [[{ text: 'Разовый донат', url: DONATE_URL }]],
          },
        },
      );
    } catch (err) {
      logger.error('subscribe command failed', err);
      await ctx
        .reply(DONATE_FALLBACK, { parse_mode: 'HTML' })
        .catch(() => null);
    }
  });

  bot.command('donate', async (ctx) => {
    try {
      const form = await deps.form(ctx.from?.id);
      const text =
        '💛 <b>Поддержать SchemeHappens</b>\n\n' +
        t(
          form,
          'Приложение бесплатное и без рекламы. Если оно тебе помогает — поддержи проект любой суммой. Спасибо 🙏',
          'Приложение бесплатное и без рекламы. Если оно вам помогает — поддержите проект любой суммой. Спасибо 🙏',
        );
      await ctx.reply(text, {
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [{ text: '💛 Поддержать проект', url: DONATE_URL }],
          ],
        },
      });
    } catch (err) {
      // Кнопка отклонена — всё равно даём рабочую ссылку текстом.
      logger.error('donate command failed', err);
      await ctx
        .reply(DONATE_FALLBACK, { parse_mode: 'HTML' })
        .catch(() => null);
    }
  });

  bot.command('therapist', async (ctx) => {
    // DEPRECATED: was `/therapist <THERAPIST_CODE>` — bypassed the new
    // admin-approval flow. Redirect users to the app's settings form.
    try {
      const form = await deps.form(ctx.from?.id);
      await ctx.reply(
        t(
          form,
          '🩺 Заявка на роль психолога подаётся в настройках приложения:\n' +
            'Открой приложение в Telegram → Настройки → «Стать специалистом» → «Я психолог — подать заявку» и заполни форму.\n' +
            'Администратор проверит заявку — решение придёт в этот чат.',
          '🩺 Заявка на роль психолога подаётся в настройках приложения:\n' +
            'Откройте приложение в Telegram → Настройки → «Стать специалистом» → «Я психолог — подать заявку» и заполните форму.\n' +
            'Администратор проверит заявку — решение придёт в этот чат.',
        ),
      );
    } catch (err) {
      logger.error('therapist command failed', err);
      await ctx.reply(THERAPIST_FALLBACK).catch(() => null);
    }
  });

  bot.command('about', async (ctx) => {
    const text = [
      '🧠 <b>Всё по схеме</b>',
      '',
      'Инструмент самопознания на основе схема-терапии: трекер потребностей, дневники схем и режимов, тесты, практики и пространство для работы с терапевтом.',
      '',
      '<b>Об авторе</b>',
      'Канал о схема-терапии — @SchemeHappens',
      'Записаться на сессию — @kotlarewski',
      '',
      'Приложение бесплатное 💛 Поддержать проект можно донатом ниже.',
    ].join('\n');
    try {
      await ctx.reply(text, {
        parse_mode: 'HTML',
        reply_markup: {
          inline_keyboard: [
            [{ text: '💛 Поддержать проект', url: DONATE_URL }],
          ],
        },
      });
    } catch (err) {
      // If the donate button URL is rejected, still show the info (with a
      // plain-text donate link) rather than a bare error.
      logger.error('about command failed', err);
      await ctx
        .reply(`${text}\n\n💛 ${DONATE_URL}`, { parse_mode: 'HTML' })
        .catch(() => null);
    }
  });
}
