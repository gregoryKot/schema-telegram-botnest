// Запрос мог дойти до площадки, а ответа нет: наш таймаут или обрыв после
// записи. Повтор такой отправки даёт дубль (connect-failure.ts — обратный случай).
import { isConnectFailure } from './connect-failure';

const AFTER_WRITE_CODES = new Set([
  'ECONNRESET',
  'EPIPE',
  'UND_ERR_SOCKET',
  'UND_ERR_HEADERS_TIMEOUT',
  'UND_ERR_BODY_TIMEOUT',
]);

interface Layer {
  name?: string;
  code?: string;
  cause?: { code?: string };
}

export function isUnansweredFailure(err: unknown): boolean {
  if (!err || typeof err !== 'object') return false;
  const e = err as Layer;
  if (e.name === 'TimeoutError' || e.name === 'AbortError') return true;
  if (isConnectFailure(err)) return false;
  return AFTER_WRITE_CODES.has(e.code ?? e.cause?.code ?? '');
}
