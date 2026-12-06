import { telemetryUrl } from '../utils/telemetryUrl';
import { describeFailure } from './describeFailure';

// Отправка пойманной ErrorBoundary ошибки на бэкенд (best-practice «видимость
// прода», 2026-07) — единственная копия для обоих фронтендов (правило №3,
// раньше жила дословным дублем в webapp).
// Без auth, fire-and-forget, keepalive — долетает даже при краше на выгрузке;
// сама никогда не бросает: телеметрия не мешает UI.
//
// H0 (аудит 2026-07-20): в url — ТОЛЬКО путь, без query/fragment. Во фрагменте
// живут секреты: у сайта после логина
// `/auth/callback#access_token=<JWT>` до 2026-11 (TTL 15 мин, хеш чистился в
// useEffect), в удалённом мини-аппе был initData (`#tgWebAppData=…&hash=…`, реплей 1 ч =
// имперсонация). Краш на фазе рендера успевал отправить секрет в логи сервера
// и в DM админа — поэтому срезает telemetryUrl, а не сами фронтенды.
// Отчёт без причины сервер считает «нашим» и будит владельца даже при обрыве
// сети (src/api/client-error-side.ts), поэтому тип требует одно из трёх:
// пойманное исключение, уже описанную причину или стек краша.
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
      void fetch(`${base}/api/client-errors`, {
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
