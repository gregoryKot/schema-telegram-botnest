// Запуск /broadcast фоном. Вынесено из telegram.broadcast.ts (храповик
// размера, правило №10); цикл рассылки — там.
import {
  describeBroadcastResult,
  runBroadcast,
  type BroadcastDeps,
  type BroadcastResult,
} from './telegram.broadcast';

/**
 * Рассылка фоном, по одной за раз. Обработчик команды Telegraf обрывается
 * через 90 с (`handlerTimeout`): при паузе 50 мс это ~1800 адресатов, а
 * ожидание по 429 делает рассылку ещё дольше. Поэтому обработчик только
 * запускает её, а итог приходит отдельным сообщением.
 */
export class BroadcastRunner {
  /** Идущая рассылка (null — свободно); вторая параллельная не стартует. */
  current: Promise<void> | null = null;

  /** false — предыдущая рассылка ещё идёт, новая не запущена. */
  start(
    deps: BroadcastDeps,
    userIds: bigint[],
    chatIds: Map<string, bigint>,
    text: string,
    reply: (msg: string) => Promise<unknown>,
    /** Память о прогоне: итог (null — оборвался) пишется до отчёта админу. */
    onFinish?: (r: BroadcastResult | null) => Promise<unknown>,
  ): boolean {
    if (this.current) return false;
    this.current = reply(
      `Начинаю рассылку для ${userIds.length} пользователей…`,
    )
      .then(() => runBroadcast(deps, userIds, chatIds, text))
      .then(async (r) => {
        await onFinish?.(r).catch((e: unknown) =>
          deps.logger.warn('broadcast: итог не записан', e),
        );
        return reply(describeBroadcastResult(r));
      })
      .catch(async (err: unknown) => {
        deps.logger.error('broadcast failed', err);
        await onFinish?.(null).catch((e: unknown) =>
          deps.logger.warn('broadcast: итог не записан', e),
        );
        return reply('❌ Ошибка рассылки. Дослать: /broadcast_resume');
      })
      // и отчёт о сбое не ушёл (Telegram недоступен) — в лог, рассылка не висит
      .catch((err: unknown) =>
        deps.logger.warn('broadcast: отчёт админу не ушёл', err),
      )
      .then(() => {
        this.current = null;
      });
    return true;
  }
}
