// Разбор исключения fetch для CalDAV: undici пишет «fetch failed», а причину
// (ENOTFOUND, ECONNRESET, UND_ERR_CONNECT_TIMEOUT, CERT_*) прячет в cause.
import { describeHttpError } from '../channel/channel-http';

/** Текст сбоя с кодом и сообщением из cause — для админки, лога и пробы. */
export const netDetail = (e: unknown): string =>
  (e as Error)?.name === 'TimeoutError'
    ? (e as Error).message
    : describeHttpError(e);

export function fetchErrorKind(e: unknown): 'timeout' | 'network' {
  const name = (e as Error)?.name;
  return name === 'TimeoutError' ||
    name === 'AbortError' ||
    /timeout|abort/i.test(netDetail(e))
    ? 'timeout'
    : 'network';
}
