// Ошибки Яндекс.Вебмастера словами: на каком шаге и что делать владельцу.
import { SearchApiError, describeError } from './http';

const NOT_READY: Record<string, string> = {
  HOST_NOT_VERIFIED: 'сайт не подтверждён в Вебмастере',
  HOST_NOT_INDEXED: 'Яндекс ещё не проиндексировал сайт',
  HOST_NOT_LOADED: 'Яндекс ещё не загрузил данные сайта',
};

/** Шаг запроса к Вебмастеру: по нему видно, где отказали. */
export type YandexStep = 'user' | 'hosts' | 'site';
const STEP: Record<YandexStep, string> = {
  user: 'проверка токена',
  hosts: 'список сайтов',
  site: 'данные сайта',
};

/** Ошибку Вебмастера — словами и с шагом. Код сверяется без привязки к
 *  статусу: HOST_NOT_VERIFIED приходит и с 403. */
export function yandexErrorText(
  e: unknown,
  step: YandexStep,
  token: string,
): string {
  const at = `шаг «${STEP[step]}»`;
  if (!(e instanceof SearchApiError))
    return `${at}: ${describeError(e, [token])}`;
  if (e.code && NOT_READY[e.code]) return NOT_READY[e.code];
  if (e.status === 401)
    return `${at}: токен отклонён (истёк? живёт 6 мес.) — нужен новый`;
  if (e.status === 403)
    return (
      `${at}: Яндекс не пускает (${e.message}) — приложению нужны оба права ` +
      `Вебмастера, webmaster:hostinfo и webmaster:verify: добавить и выпустить токен заново`
    );
  return `${at}: ${describeError(e, [token])}`;
}
