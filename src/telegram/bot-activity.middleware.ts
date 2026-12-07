// Действие человека в боте (сообщение, нажатие кнопки) — тоже «заход» для
// удержания в /stats и админки, как открытие сайта. Наши рассылки апдейтов не
// рождают, поэтому сюда не попадают.
import { Logger } from '@nestjs/common';
import type { Context, Middleware, Telegraf } from 'telegraf';
import { canonicalUserId } from '../auth/telegram-identity';
import { upsertAppActivity } from '../bot/app-activity';
import type { PrismaService } from '../prisma/prisma.service';
import { localDate } from '../utils/tz';

export const ACTIVITY_CACHE_LIMIT = 20_000;

/** Записать заход; вернуть пояс и день, за который он записан. */
export type RecordBotActivity = (
  telegramId: number,
) => Promise<{ tz: string; date: string }>;

export function prismaBotActivityRecorder(
  prisma: PrismaService,
): RecordBotActivity {
  return async (telegramId) =>
    upsertAppActivity(prisma, await canonicalUserId(prisma, telegramId), 'bot');
}

interface ActivityContext {
  from?: { id: number; is_bot?: boolean };
  message?: unknown;
  callbackQuery?: unknown;
}

/**
 * Не чаще раза в день на человека: в памяти — пояс и день последней записи,
 * повтор в тот же день не идёт в БД. Запись — в фоне, ответ человеку не ждёт.
 */
export function botActivityMiddleware(
  record: RecordBotActivity,
  logger: Pick<Logger, 'warn'> = new Logger('BotActivity'),
): Middleware<Context> {
  const recorded = new Map<number, { tz: string; date: string }>();
  const pending = new Set<number>();
  return (ctx: ActivityContext, next: () => Promise<void>) => {
    const from = ctx.from;
    const byPerson =
      ctx.message !== undefined || ctx.callbackQuery !== undefined;
    if (from && !from.is_bot && byPerson && !pending.has(from.id)) {
      const last = recorded.get(from.id);
      if (!last || localDate(last.tz) !== last.date) {
        pending.add(from.id);
        void record(from.id)
          .then((r) => {
            recorded.delete(from.id);
            recorded.set(from.id, r);
            if (recorded.size > ACTIVITY_CACHE_LIMIT) {
              recorded.delete(recorded.keys().next().value as number);
            }
          })
          .catch((err: unknown) =>
            logger.warn(`Заход из бота не записан: ${String(err)}`),
          )
          .finally(() => pending.delete(from.id));
      }
    }
    return next();
  };
}

/** После предохранителей апдейтов, до хендлеров. */
export function installBotActivity(
  bot: Telegraf<Context>,
  prisma: PrismaService,
): void {
  bot.use(botActivityMiddleware(prismaBotActivityRecorder(prisma)));
}
