// Цикл рассылки /broadcast: темп и 429 — через PacedSender, как у очереди уведомлений;
// срок ожидания дольше бюджета останавливает рассылку, остаток виден в итоге.
import type { Logger } from '@nestjs/common';
import type { Context, Telegraf } from 'telegraf';
import type { AccountService } from '../bot/account.service';
import { classifySendFailure } from './telegram-error';
import { PacedSender, type PaceOptions } from './telegram.paced-sender';
import { sendBounded } from './telegram.send-bounded';

// Разовая команда админа: пауза мягче очереди, бюджет щедрый, но конечный —
// retry_after в час не повод держать обработчик час.
export const BROADCAST_PAUSE_MS = 50;
export const BROADCAST_BUDGET_MS = 10 * 60_000;

/** Состояния прогона (BroadcastRun.status). */
export const BROADCAST_STATUSES = [
  'pending',
  'running',
  'done',
  'failed',
  'cancelled',
  'interrupted',
] as const;
export type BroadcastStatus = (typeof BROADCAST_STATUSES)[number];

export interface BroadcastDeps {
  bot: Telegraf<Context>;
  accountService: Pick<AccountService, 'markUserBlocked'>;
  logger: Logger;
  pace?: PaceOptions;
  /** И после «без чата»: иначе досылка посчитает пропущенного повторно. */
  onProgress?: (cursor: bigint, r: BroadcastResult) => Promise<unknown>;
}

export interface BroadcastResult {
  sent: number;
  failed: number;
  /** Нет чата в Telegram (вход через Google, почту, MAX). */
  skipped: number;
  /** Не отправлено: Telegram попросил ждать дольше, чем есть у рассылки. */
  limited: number;
}

export async function runBroadcast(
  deps: BroadcastDeps,
  userIds: bigint[],
  chatIds: Map<string, bigint>,
  text: string,
): Promise<BroadcastResult> {
  const pacer = new PacedSender({
    pauseMs: BROADCAST_PAUSE_MS,
    budgetMs: BROADCAST_BUDGET_MS,
    ...deps.pace,
  });
  const r: BroadcastResult = { sent: 0, failed: 0, skipped: 0, limited: 0 };
  for (const [i, uid] of userIds.entries()) {
    const chatId = chatIds.get(uid.toString());
    if (chatId === undefined) {
      r.skipped++;
      await deps.onProgress?.(uid, r);
      continue;
    }
    try {
      // Plain text — no parse_mode: случайная разметка в тексте не должна
      // ронять рассылку половине людей. Number(chatId) — чат в Telegram
      // (< 2^53, telegraf ждёт number), не userId.
      const result = await pacer.send(() =>
        sendBounded(deps.bot, Number(chatId), text, { parse_mode: undefined }),
      );
      if (result !== 'sent') {
        r.limited = userIds
          .slice(i)
          .filter((u) => chatIds.has(u.toString())).length;
        break;
      }
      r.sent++;
    } catch (err: unknown) {
      r.failed++;
      if (classifySendFailure(err) !== 'transient') {
        await deps.accountService
          .markUserBlocked(uid)
          .catch((e) => deps.logger.warn('markUserBlocked failed', e));
      }
    }
    await deps.onProgress?.(uid, r);
  }
  return r;
}

/** Итог для админа. Безлично: текст читает только админ, но гейты форм
 * обращения и рода смотрят весь src/. */
export function describeBroadcastResult(r: BroadcastResult): string {
  return (
    `✅ Готово: ${r.sent} доставлено, ${r.failed} ошибок` +
    (r.skipped > 0 ? `, ${r.skipped} без чата в Telegram` : '') +
    (r.limited > 0
      ? `, ${r.limited} не отправлено: Telegram попросил подождать ` +
        `дольше, чем рассчитана рассылка. Дослать: /broadcast_resume`
      : '')
  );
}
