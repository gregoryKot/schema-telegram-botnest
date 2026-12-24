import { fetchWithTimeout } from './fetchWithTimeout';
import { telemetryUrl } from '../utils/telemetryUrl';
import { describeFailure } from './describeFailure';

// Отчёт о сбое на бэкенд, один на все фронтенды (№3): без auth, keepalive, не бросает.
// H0: в url только путь — во фрагменте бывают секреты (JWT, initData), их режет telemetryUrl.
// Причина обязательна по типу: без неё сервер считает отчёт нашим и будит владельца
// даже при обрыве сети (src/utils/client-error-side.ts).
type ClientErrorWhere = { message: string; section: string };
export type ClientErrorPayload =
  | (ClientErrorWhere & { error: unknown })
  | (ClientErrorWhere & { cause: string })
  | (ClientErrorWhere & { stack: string | undefined; componentStack?: string });

const MESSAGE_MAX = 500;

/** Текст отчёта с причиной на конце: причина не срезается усечением. */
export function clientErrorMessage(payload: ClientErrorPayload): string {
  const cause =
    'error' in payload
      ? describeFailure(payload.error)
      : 'cause' in payload
        ? payload.cause
        : '';
  if (!cause) return payload.message.slice(0, MESSAGE_MAX);
  const tail = `: ${cause}`.slice(0, MESSAGE_MAX);
  return payload.message.slice(0, MESSAGE_MAX - tail.length) + tail;
}

export function createClientErrorReporter(
  base: string,
  source: 'webapp' | 'miniapp',
) {
  return function reportClientError(payload: ClientErrorPayload): void {
    try {
      const crash = 'stack' in payload ? payload : undefined;
      void fetchWithTimeout(`${base}/api/client-errors`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          message: clientErrorMessage(payload),
          section: payload.section.slice(0, 120),
          stack: crash?.stack?.slice(0, 4000),
          componentStack: crash?.componentStack?.slice(0, 4000),
          source,
          url:
            typeof location !== 'undefined'
              ? telemetryUrl(location.href)
              : undefined,
        }),
        keepalive: true,
      }).catch(() => {});
    } catch {
      /* best-effort */
    }
  };
}
