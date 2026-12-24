// Long-polling с ретраем: Telegraf на 409 завершает цикл навсегда, поэтому ретраим бесконечно (сдаться =
// мёртвый бот до деплоя); warn на попытку, error — на 5-й подряд и раз в ERROR_REPEAT_EVERY.
import type { Logger } from '@nestjs/common';
import type { Context, Telegraf } from 'telegraf';
import { pollingStatus } from '../infra/self-check/polling-status';

/** Паузы перед 1-й, 2-й, 3-й попытками; дальше — раз в минуту. */
export const RETRY_DELAYS_MS = [5_000, 15_000, 60_000];
/** С какой подряд неудачи warn превращается в error (→ DM владельцу). */
export const ERROR_AFTER_FAILURES = 5;
/** Дальше error повторяется раз в столько неудач (≈ раз в 15 минут). */
export const ERROR_REPEAT_EVERY = 15;

export function retryDelayMs(
  failures: number,
  delays: readonly number[] = RETRY_DELAYS_MS,
): number {
  return delays[Math.min(failures, delays.length) - 1];
}

/** Нужно ли на этой по счёту подряд неудаче поднять error. */
export function shouldAlert(failures: number): boolean {
  return (
    failures === ERROR_AFTER_FAILURES ||
    (failures > ERROR_AFTER_FAILURES &&
      (failures - ERROR_AFTER_FAILURES) % ERROR_REPEAT_EVERY === 0)
  );
}

export function isPollingConflict(err: unknown): boolean {
  if ((err as { code?: number })?.code === 409) return true;
  const msg = String(err);
  return msg.includes('409') || msg.includes('terminated by other');
}

/** getUpdates основного цикла поллинга (а не служебный sync offset). */
function isLongPoll(args: readonly unknown[]): boolean {
  if (args[0] !== 'getUpdates') return false;
  const timeout = (args[1] as { timeout?: unknown } | undefined)?.timeout;
  return typeof timeout === 'number' && timeout > 0;
}

export class BotLauncher {
  private failures = 0;
  private stopped = false;
  private timer: NodeJS.Timeout | undefined;

  constructor(
    private readonly bot: Telegraf<Context>,
    private readonly logger: Logger,
    /** Паузы между попытками; тесты передают короткие. */
    private readonly delays: readonly number[] = RETRY_DELAYS_MS,
  ) {}

  start(): void {
    this.logger.log('Bot launch initiated');
    pollingStatus.set('starting');
    this.watchGetUpdates();
    this.attempt();
  }

  /**
   * Цикл, который уже идёт, рвёт владелец (`bot.stop()`); цикл, который
   * поднимет попытка в полёте, гасит watchGetUpdates — см. там.
   */
  stop(): void {
    this.stopped = true;
    if (this.timer) clearTimeout(this.timer);
    pollingStatus.set('stopped');
  }

  /**
   * `running` — только после ответа long-poll getUpdates (`timeout` > 0): служебный из `finally` обнулял бы
   * счётчик неудач. Long-poll после stop() обрывается до сети, иначе поздний старт поллит вечно. */
  private watchGetUpdates(): void {
    const tg = this.bot.telegram as unknown as
      { callApi?: (...args: unknown[]) => Promise<unknown> } | undefined;
    const original = tg?.callApi;
    if (!tg || !original) return;
    tg.callApi = async (...args: unknown[]) => {
      // Long-poll зовёт уже созданный цикл, поэтому bot.stop() рвёт именно
      // его; запрос с оборванным сигналом в сеть не уходит (AbortError).
      if (this.stopped && isLongPoll(args)) this.bot.stop('BotLauncher.stop');
      const result: unknown = await original.call(tg, ...args);
      if (isLongPoll(args) && !this.stopped) {
        this.failures = 0;
        pollingStatus.set('running');
      }
      return result;
    };
  }

  private attempt(): void {
    let launched: Promise<void>;
    try {
      // dropPendingUpdates: false — намеренно. true стирает на стороне
      // Telegram всё, что люди написали боту за окно деплоя (стоп старого
      // контейнера → старт нового), а деплоев несколько в день (backend#16).
      // Хвост после долгого простоя режет telegram.stale-updates.ts.
      launched = this.bot.launch({ dropPendingUpdates: false });
    } catch (err) {
      this.onFailure(err);
      return;
    }
    launched.then(
      () => {
        // Резолв без stop() — поллинг закончился сам. Telegraf так не делает,
        // но если сделает, тишина недопустима: проба покраснеет через 2 минуты.
        if (this.stopped) return;
        this.logger.warn('Bot polling завершился без ошибки и без остановки');
        pollingStatus.set('failed', 'поллинг завершился сам');
      },
      (err: unknown) => this.onFailure(err),
    );
  }

  private onFailure(err: unknown): void {
    if (this.stopped) return;
    this.failures += 1;
    const delayMs = retryDelayMs(this.failures, this.delays);
    const reason = isPollingConflict(err)
      ? '409: getUpdates ведёт другой экземпляр бота (или Telegram ещё держит ' +
        'запрос старого контейнера)'
      : String(err);
    pollingStatus.set('failed', reason.slice(0, 200));
    const text =
      `Bot polling не работает (подряд неудач: ${this.failures}), ` +
      `ретрай через ${delayMs / 1000} с: ${reason}`;
    if (shouldAlert(this.failures)) this.logger.error(text, err);
    else this.logger.warn(text);
    this.timer = setTimeout(() => this.attempt(), delayMs);
    this.timer.unref();
  }
}
