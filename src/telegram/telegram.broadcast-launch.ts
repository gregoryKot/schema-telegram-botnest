// Запуск прогона /broadcast и его продолжение. Курсор — последний обработанный
// userId: адресаты идут по возрастанию userId, курсор пишется после каждого.
import type { Logger } from '@nestjs/common';
import type { Prisma } from '@prisma/client';
import { Markup, type Context, type Telegraf } from 'telegraf';
import type { AccountService } from '../bot/account.service';
import type { BroadcastKind } from '../bot/ads-consent.service';
import type { PrismaService } from '../prisma/prisma.service';
import { isAdminSender } from '../utils/admin-alert';
import { failCallback } from './callback-failure';
import type { BroadcastResult, BroadcastStatus } from './telegram.broadcast';
import type { BroadcastRunner } from './telegram.broadcast-runner';

export const BROADCAST_RESUME = 'bc_resume';
export const RUN_ID = /^[0-9a-f-]{36}$/;

/** Дослать можно прерванный, упавший и остановленный по 429 прогон. */
const RESUMABLE: Prisma.BroadcastRunWhereInput = {
  OR: [
    { status: { in: ['interrupted', 'failed'] } },
    { status: 'done', limited: { gt: 0 } },
  ],
};

export interface BroadcastCmdDeps {
  bot: Telegraf<Context>;
  prisma: PrismaService;
  accountService: AccountService;
  runner: BroadcastRunner;
  logger: Logger;
}

const STATUS_RU: Record<string, string> = {
  pending: 'ждёт подтверждения',
  running: 'уже запущена, итог придёт сюда',
  interrupted: 'прервана перезапуском', // broadcast-reaper
  done: 'уже отправлена',
  failed: 'оборвалась с ошибкой',
  cancelled: 'отменена',
} satisfies Record<BroadcastStatus, string>;

type RunCounts = { status: string } & BroadcastResult;

/** Неизвестный тип — рекламный: узкий круг надёжнее широкого. */
export const asKind = (k: string): BroadcastKind =>
  k === 'service' ? 'service' : 'ads';

export function runSummary(r: RunCounts): string {
  const base = `Эта рассылка ${STATUS_RU[r.status] ?? r.status}`;
  const counts = ['done', 'failed', 'interrupted'].includes(r.status)
    ? `: ${r.sent} доставлено, ${r.failed} ошибок, ${r.skipped} без чата, ${r.limited} не отправлено`
    : '';
  const resumable =
    r.status === 'interrupted' ||
    r.status === 'failed' ||
    (r.status === 'done' && r.limited > 0);
  return `${base}${counts}. ${resumable ? 'Дослать оставшимся: /broadcast_resume' : 'Повторно не отправляется.'}`;
}

export async function recipients(d: BroadcastCmdDeps, kind: BroadcastKind) {
  const ids = await d.accountService.getBroadcastUserIds(kind);
  // Порядок по userId — на нём держится курсор продолжения.
  const userIds = [...ids].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0));
  // Адрес в Telegram — не userId: у входа через Google, почту и MAX он в веб-диапазоне.
  const chatIds = await d.accountService.telegramIdsFor(userIds);
  return { userIds, chatIds };
}

export async function alreadyText(
  d: BroadcastCmdDeps,
  id: string,
): Promise<string> {
  const run = await d.prisma.broadcastRun.findUnique({ where: { id } });
  return run ? runSummary(run) : 'Такой рассылки нет.';
}

/** Условный перевод в running (выигрывает одно нажатие), затем отправка тем, кто после курсора. */
export async function claimAndLaunch(
  d: BroadcastCmdDeps,
  id: string,
  from: Prisma.BroadcastRunWhereInput,
  reply: (m: string) => Promise<unknown>,
): Promise<void> {
  if (d.runner.current) {
    await reply('⏳ Предыдущая рассылка ещё идёт, итог придёт сюда');
    return;
  }
  const claimed = await d.prisma.broadcastRun.updateMany({
    where: { id, ...from },
    data: { status: 'running', startedAt: new Date(), finishedAt: null },
  });
  if (claimed.count === 0) {
    await reply(await alreadyText(d, id));
    return;
  }
  const save = (data: Prisma.BroadcastRunUpdateInput) =>
    d.prisma.broadcastRun.update({ where: { id }, data });
  try {
    const run = await d.prisma.broadcastRun.findUniqueOrThrow({
      where: { id },
    });
    const { userIds, chatIds } = await recipients(d, asKind(run.kind));
    const { cursor, sent, failed, skipped } = run; // снимок до записи хода
    const todo = userIds.filter((u) => cursor === null || u > cursor);
    // Счёт прогона = уже записанное + эта часть; limited — только свежий.
    const total = (r: BroadcastResult): BroadcastResult => ({
      sent: sent + r.sent,
      failed: failed + r.failed,
      skipped: skipped + r.skipped,
      limited: r.limited,
    });
    const started = d.runner.start(
      {
        bot: d.bot,
        accountService: d.accountService,
        logger: d.logger,
        onProgress: (cursor, r) => save({ cursor, ...total(r) }),
      },
      todo,
      chatIds,
      run.text,
      reply,
      (r) =>
        save({
          status: r ? 'done' : 'failed',
          finishedAt: new Date(),
          ...(r ? total(r) : {}),
        }),
    );
    if (!started) throw new Error('broadcast runner busy');
  } catch (err) {
    await save({ status: 'failed', finishedAt: new Date() }).catch(
      (e: unknown) => d.logger.warn('broadcast: статус failed не записан', e),
    );
    throw err;
  }
}

export function registerBroadcastResume(d: BroadcastCmdDeps): void {
  d.bot.command('broadcast_resume', async (ctx) => {
    try {
      if (!isAdminSender(ctx.from)) {
        await ctx.reply('⛔ Нет доступа');
        return;
      }
      const run = await d.prisma.broadcastRun.findFirst({
        where: RESUMABLE,
        orderBy: { createdAt: 'desc' },
      });
      if (!run) {
        await ctx.reply('Недосланных рассылок нет.');
        return;
      }
      await ctx.reply(
        `${runSummary(run)}\n\n${run.text}\n\nДослать тем, кому она ещё не ушла?`,
        Markup.inlineKeyboard([
          Markup.button.callback('Дослать', `${BROADCAST_RESUME}:${run.id}`),
        ]),
      );
    } catch (err) {
      d.logger.error('broadcast_resume command failed', err);
      await ctx.reply('❌ Ошибка рассылки').catch(() => null);
    }
  });

  d.bot.action(new RegExp(`^${BROADCAST_RESUME}:(.+)$`), async (ctx) => {
    try {
      if (!isAdminSender(ctx.from)) {
        await ctx.answerCbQuery('⛔ Нет доступа', { show_alert: true });
        return;
      }
      await ctx.answerCbQuery();
      const id = (ctx.match as unknown as string[])[1];
      if (!RUN_ID.test(id)) return;
      await ctx.editMessageReplyMarkup(undefined).catch(() => null);
      await claimAndLaunch(d, id, RESUMABLE, (m) => ctx.reply(m));
    } catch (err) {
      await failCallback(d.logger, ctx, 'broadcast resume', err);
    }
  });
}
