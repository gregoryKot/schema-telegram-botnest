// /broadcast в два шага: предпросмотр пишет BroadcastRun (pending); «Отправить»
// переводит его в running условным UPDATE — повтор и рестарт не шлют дважды.
import { Markup } from 'telegraf';
import { isAdminSender } from '../utils/admin-alert';
import { failCallback } from './callback-failure';
import {
  alreadyText,
  claimAndLaunch,
  recipients,
  registerBroadcastResume,
  RUN_ID,
  type BroadcastCmdDeps,
} from './telegram.broadcast-launch';

export const BROADCAST_SEND = 'bc_send';
export const BROADCAST_CANCEL = 'bc_cancel';

export function registerBroadcast(d: BroadcastCmdDeps): void {
  registerBroadcastResume(d);
  d.bot.command('broadcast', async (ctx) => {
    try {
      if (!isAdminSender(ctx.from)) {
        await ctx.reply('⛔ Нет доступа');
        return;
      }
      const text = (ctx.message as { text?: string } | undefined)?.text
        ?.slice('/broadcast '.length)
        .trim();
      if (!text) {
        await ctx.reply('Текст пустой. Формат: /broadcast <сообщение>');
        return;
      }
      const { userIds, chatIds } = await recipients(d);
      const run = await d.prisma.broadcastRun.create({
        data: {
          adminId: await d.accountService.canonicalUserId(ctx.from.id),
          text,
          recipients: chatIds.size,
        },
        select: { id: true },
      });
      await ctx.reply(
        `Предпросмотр рассылки:\n\n${text}\n\nПолучателей в Telegram: ${chatIds.size} из ${userIds.length}. Отправить?`,
        Markup.inlineKeyboard([
          Markup.button.callback('Отправить', `${BROADCAST_SEND}:${run.id}`),
          Markup.button.callback('Отмена', `${BROADCAST_CANCEL}:${run.id}`),
        ]),
      );
    } catch (err) {
      d.logger.error('broadcast command failed', err);
      await ctx.reply('❌ Ошибка рассылки').catch(() => null);
    }
  });

  d.bot.action(
    new RegExp(`^(${BROADCAST_SEND}|${BROADCAST_CANCEL}):(.+)$`),
    async (ctx) => {
      try {
        if (!isAdminSender(ctx.from)) {
          await ctx.answerCbQuery('⛔ Нет доступа', { show_alert: true });
          return;
        }
        await ctx.answerCbQuery();
        const [, action, id] = ctx.match as unknown as string[];
        if (!RUN_ID.test(id)) return;
        await ctx.editMessageReplyMarkup(undefined).catch(() => null);
        if (action === BROADCAST_CANCEL) {
          const r = await d.prisma.broadcastRun.updateMany({
            where: { id, status: 'pending' },
            data: { status: 'cancelled', finishedAt: new Date() },
          });
          await ctx.reply(
            r.count ? 'Рассылка отменена' : await alreadyText(d, id),
          );
          return;
        }
        await claimAndLaunch(d, id, { status: 'pending' }, (m) => ctx.reply(m));
      } catch (err) {
        await failCallback(d.logger, ctx, 'broadcast confirm', err);
      }
    },
  );
}
