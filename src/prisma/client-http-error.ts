import { HttpException } from '@nestjs/common';

// Ошибки express-слоя (http-errors) отдаются своим 4xx без алерта. Признак узкий — `expose === true`:
// числовой `status` есть и у AxiosError, чужой 404 остаётся нашей аварией.
const CLIENT_ERROR_MESSAGES: Record<number, string> = {
  413: 'Слишком большой запрос',
  415: 'Неподдерживаемый формат данных',
};

export interface ClientHttpError {
  status: number;
  /** Класс исходной ошибки — для лога (сообщение в лог не идёт). */
  name: string;
  /** Наш текст для клиента, не сырой текст body-parser. */
  message: string;
}

export function clientHttpError(
  exception: unknown,
): ClientHttpError | undefined {
  const source = unwrapNestHttpError(exception);
  if (!(source instanceof Error)) return undefined;
  const e = source as Error & { expose?: unknown; status?: unknown };
  if (e.expose !== true) return undefined;
  if (typeof e.status !== 'number' || e.status < 400 || e.status >= 500)
    return undefined;
  const message = CLIENT_ERROR_MESSAGES[e.status] ?? 'Некорректный запрос';
  return { status: e.status, name: e.name, message };
}

// С Nest 12.4 http-errors приходят обёрнутыми в HttpException; обёртку узнаём по совпадению текста с `cause`,
// прикладной HttpException со своим текстом идёт как есть.
function unwrapNestHttpError(exception: unknown): unknown {
  if (!(exception instanceof HttpException)) return exception;
  const { cause } = exception;
  return cause instanceof Error && cause.message === exception.message
    ? cause
    : undefined;
}
