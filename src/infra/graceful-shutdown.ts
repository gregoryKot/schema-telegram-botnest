import { Logger } from '@nestjs/common';

// Docker даёт 10 с до SIGKILL: зависший close() обрываем сами и со строкой в логе.
export const SHUTDOWN_LIMIT_MS = 8_000;

/** SIGTERM/SIGINT → app.close() со страховочным таймером выхода. */
export function registerShutdown(
  app: { close(): Promise<unknown> },
  proc: Pick<NodeJS.Process, 'on' | 'exit'> = process,
  limitMs: number = SHUTDOWN_LIMIT_MS,
): void {
  const logger = new Logger('Shutdown');
  let closing = false;
  const stop = () => {
    if (closing) return;
    closing = true;
    // unref: чистое завершение таймер не задерживает.
    setTimeout(() => {
      logger.warn(`close() не уложился в ${limitMs} мс — выход`);
      proc.exit(1);
    }, limitMs).unref();
    app.close().catch((e: unknown) => {
      logger.warn(`close() упал: ${(e as Error).message}`);
      proc.exit(1);
    });
  };
  proc.on('SIGTERM', stop);
  proc.on('SIGINT', stop);
}
