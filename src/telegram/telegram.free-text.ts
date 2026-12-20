// Свободный текст боту (правило №7): бот его не читает, но кризисную фразу
// узнаёт и отвечает карточкой с телефонами доверия. Текст нигде не пишем:
// ни в лог, ни в аналитику — только факт срабатывания (surface=bot).
import type { Context, Telegraf } from 'telegraf';
import type { Logger } from '@nestjs/common';
import type { BotService } from '../bot/bot.service';
import { resolveForm } from './telegram.reply-helpers';
import type { AccountService } from '../bot/account.service';
import type { AnalyticsService } from '../analytics/analytics.service';
import { Markup } from 'telegraf';
import { CRISIS_HOTLINES, detectCrisis } from './crisis-mirror/crisisMarkers';
import { openDiaryButton } from '../notification/notification.buttons';
import { t, AddressForm } from '../notification/address-form';

/** Указатель не чаще раза в это окно на человека; карточка — всегда. */
export const POINTER_WINDOW_MS = 10 * 60_000;

export function crisisCardText(form: AddressForm): string {
  const [adult, child] = CRISIS_HOTLINES;
  return (
    t(
      form,
      'Тебе сейчас тяжело, и это важно. Позвонить можно прямо сейчас: бесплатно, круглосуточно, анонимно.',
      'Вам сейчас тяжело, и это важно. Позвонить можно прямо сейчас: бесплатно, круглосуточно, анонимно.',
    ) + `\n\n📞 ${adult.display}\n📞 ${child.display} (${child.audienceNote})`
  );
}

export const POINTER_TEXT =
  'Бот переписку не ведёт. Дневники и практики живут в приложении, кнопка ниже откроет его.';

export interface FreeTextDeps {
  form: (rawId: number | undefined) => Promise<AddressForm>;
  /** Событие срабатывания карточки; без текста сообщения. */
  trackCrisis: (rawId: number) => Promise<void>;
  lastPointer: Map<number, number>;
  now: () => number;
}

/** Забыть окна, которые уже закончились (вызывать по таймеру). */
export function sweepPointerWindow(
  lastPointer: Map<number, number>,
  now: number,
): void {
  for (const [id, at] of lastPointer)
    if (now - at >= POINTER_WINDOW_MS) lastPointer.delete(id);
}

/** Ответ на обычное текстовое сообщение; команды и не-текст отдаёт дальше. */
export async function handleFreeText(
  deps: FreeTextDeps,
  ctx: Context,
  next: () => Promise<void>,
): Promise<void> {
  const text = (ctx.message as { text?: string } | undefined)?.text;
  const rawId = ctx.from?.id;
  if (!text || !rawId || text.startsWith('/')) return next();
  // Сбой поиска формы не должен отнять карточку у человека в кризисе.
  const form = await deps.form(rawId).catch((): AddressForm => 'ty');
  if (detectCrisis(text)) {
    await ctx.reply(crisisCardText(form));
    await deps.trackCrisis(rawId);
    return;
  }
  const now = deps.now();
  const last = deps.lastPointer.get(rawId);
  if (last !== undefined && now - last < POINTER_WINDOW_MS) return;
  deps.lastPointer.set(rawId, now);
  await ctx.reply(POINTER_TEXT, Markup.inlineKeyboard([[openDiaryButton]]));
}

interface RegisterDeps {
  accountService: AccountService;
  botService: BotService;
  analytics: Pick<AnalyticsService, 'track'>;
}

/** Вешает обработчик text (после команд); владеет окном указателя и его уборкой. */
export function registerFreeText(
  bot: Telegraf<Context>,
  logger: Logger,
  deps: RegisterDeps,
): void {
  const lastPointer = new Map<number, number>();
  setInterval(
    () => sweepPointerWindow(lastPointer, Date.now()),
    30 * 60_000,
  ).unref();
  bot.on('text', async (ctx, next) => {
    try {
      await handleFreeText(
        {
          form: (rawId) =>
            resolveForm(deps.accountService, deps.botService, rawId),
          trackCrisis: async (rawId) => {
            const userId = await deps.accountService.canonicalUserId(rawId);
            await deps.analytics.track(userId, 'crisis_card_shown', {
              surface: 'bot',
            });
          },
          lastPointer,
          now: () => Date.now(),
        },
        ctx,
        next,
      );
    } catch (err) {
      // Текст сообщения в лог не идёт: только ошибка.
      logger.error('free text handler failed', err);
    }
  });
}
