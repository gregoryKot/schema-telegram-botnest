// /broadcast в два шага: предпросмотр пишет BroadcastRun (pending); «Отправить»
// переводит его в running условным UPDATE — повтор и рестарт не шлют дважды.
import { Markup } from 'telegraf';
import { BROADCAST_KINDS } from '../bot/ads-consent.service';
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
import { prepareBroadcast } from './telegram.ads-marking';

export const BROADCAST_SEND = 'bc_send';
export const BROADCAST_CANCEL = 'bc_cancel';
// Служебная — о самом сервисе, всем; рекламная (платные услуги, сторонние
// предложения) — только давшим согласие, с пометкой и отказом (38-ФЗ ст.18).
export const BROADCAST_COMMAND = {
  service: 'broadcast',
  ads: 'broadcast_ads',
} as const;
const KIND_TITLE = {
  service: 'Служебная рассылка (всем)',
  ads: 'Рекламная рассылка (только с согласием)',
} as const;

export function registerBroadcast(d: BroadcastCmdDeps): void {
  registerBroadcastResume(d);
  for (const kind of BROADCAST_KINDS) {
    const cmd = BROADCAST_COMMAND[kind];
    d.bot.command(cmd, async (ctx) => {
      try {
        if (!isAdminSender(ctx.from)) {
          await ctx.reply('⛔ Нет доступа');
          return;
        }
        const raw = (ctx.message as { text?: string } | undefined)?.text
          ?.slice(`/${cmd} `.length)
          .trim();
        const prep = prepareBroadcast(kind, raw ?? '', cmd);
        if (!prep.ok) {
          await ctx.reply(prep.error);
          return;
        }
        const { userIds, chatIds } = await recipients(d, kind);
        const run = await d.prisma.broadcastRun.create({
          data: {
            adminId: await d.accountService.canonicalUserId(ctx.from.id),
            ...prep.row,
            kind,
            recipients: chatIds.size,
          },
          select: { id: true },
        });
        await ctx.reply(
          `${KIND_TITLE[kind]}, предпросмотр:\n\n${prep.row.text}\n\nПолучателей в Telegram: ${chatIds.size} из ${userIds.length}. Отправить?`,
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
  }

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
