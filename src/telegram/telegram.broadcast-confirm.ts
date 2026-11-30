// /broadcast в два шага: команда показывает предпросмотр и пишет прогон в
// BroadcastRun (pending); кнопка «Отправить» переводит его в running одним
// условным UPDATE — второе нажатие и рестарт не шлют повторно, а итог виден.
import type { Logger } from '@nestjs/common';
import { Markup, type Context, type Telegraf } from 'telegraf';
import type { AccountService } from '../bot/account.service';
import type { PrismaService } from '../prisma/prisma.service';
import { isAdminSender } from '../utils/admin-alert';
import { failCallback } from './callback-failure';
import type { BroadcastResult } from './telegram.broadcast';
import type { BroadcastRunner } from './telegram.broadcast-runner';

export const BROADCAST_SEND = 'bc_send';
export const BROADCAST_CANCEL = 'bc_cancel';
const RUN_ID = /^[0-9a-f-]{36}$/;

interface Deps {
  bot: Telegraf<Context>;
  prisma: PrismaService;
  accountService: AccountService;
  runner: BroadcastRunner;
  logger: Logger;
}

const STATUS_RU: Record<string, string> = {
  pending: 'ждёт подтверждения',
  running: 'уже запущена (если итога нет, процесс мог перезапуститься)',
  done: 'уже отправлена',
  failed: 'оборвалась с ошибкой',
  cancelled: 'отменена',
};

function runSummary(r: {
  status: string;
  sent: number;
  failed: number;
  skipped: number;
  limited: number;
}): string {
  const base = `Эта рассылка ${STATUS_RU[r.status] ?? r.status}`;
  return r.status === 'done' || r.status === 'failed'
    ? `${base}: ${r.sent} доставлено, ${r.failed} ошибок, ${r.skipped} без чата, ${r.limited} не отправлено. Повторно не отправляется.`
    : `${base}. Повторно не отправляется.`;
}

export function registerBroadcast(d: Deps): void {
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
        await confirm(d, id, (m) => ctx.reply(m));
      } catch (err) {
        await failCallback(d.logger, ctx, 'broadcast confirm', err);
      }
    },
  );
}

async function recipients(d: Deps) {
  const userIds = await d.accountService.getBroadcastUserIds();
  // Адрес в Telegram — не userId: у входа через Google, почту и MAX он в веб-диапазоне.
  const chatIds = await d.accountService.telegramIdsFor(userIds);
  return { userIds, chatIds };
}

async function alreadyText(d: Deps, id: string): Promise<string> {
  const run = await d.prisma.broadcastRun.findUnique({ where: { id } });
  return run ? runSummary(run) : 'Такой рассылки нет.';
}

async function confirm(
  d: Deps,
  id: string,
  reply: (m: string) => Promise<unknown>,
): Promise<void> {
  if (d.runner.current) {
    await reply('⏳ Предыдущая рассылка ещё идёт, итог придёт сюда');
    return;
  }
  // Единственный путь к отправке: выигрывает ровно одно нажатие.
  const claimed = await d.prisma.broadcastRun.updateMany({
    where: { id, status: 'pending' },
    data: { status: 'running', startedAt: new Date() },
  });
  if (claimed.count === 0) {
    await reply(await alreadyText(d, id));
    return;
  }
  const finish = (status: string, r?: BroadcastResult | null) =>
    d.prisma.broadcastRun.update({
      where: { id },
      data: { status, finishedAt: new Date(), ...(r ?? {}) },
    });
  try {
    const run = await d.prisma.broadcastRun.findUniqueOrThrow({
      where: { id },
    });
    const { userIds, chatIds } = await recipients(d);
    const started = d.runner.start(
      { bot: d.bot, accountService: d.accountService, logger: d.logger },
      userIds,
      chatIds,
      run.text,
      reply,
      (r) => finish(r ? 'done' : 'failed', r),
    );
    if (!started) throw new Error('broadcast runner busy');
  } catch (err) {
    await finish('failed').catch((e: unknown) =>
      d.logger.warn('broadcast: статус failed не записан', e),
    );
    throw err;
  }
}
