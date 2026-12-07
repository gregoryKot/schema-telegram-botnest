import type { ClientErrorSection } from './client-error-section';

// Чья сторона у отчёта фронтенда: «наша» будит владельца сводкой в личку
// (client-errors-digest.ts), «не наша» только считается в /stats. Решение
// владельца 2026-12-06: обрыв сети у пользователя не будит, падение у нас —
// приходит с текстом ошибки и местом. Причину клиент кладёт в текст
// закрытым списком (shared/src/api/describeFailure.ts: `HTTP <код>`, `network`,
// `timeout`, `parse`), коды экрана входа — webapp/.../authErrorReasons.ts.
// Всё, что не распознано, — наше: лишний сигнал дешевле пропущенной аварии.

export const CLIENT_ERROR_CAUSES = [
  'network',
  'timeout',
  'http4xx',
  'http5xx',
  'stale_chunk',
  'auth_user',
  'server_reported',
  'parse',
  'auth_config',
  'auth_signature',
  'invariant',
  'crash',
  'unknown',
] as const;
export type ClientErrorCause = (typeof CLIENT_ERROR_CAUSES)[number];

/** Причины, которые бывают «не нашей стороной»: у каждой строка в /stats. */
export const THEIRS_CAUSES = [
  'network',
  'timeout',
  'http4xx',
  'stale_chunk',
  'auth_user',
  'server_reported',
] as const satisfies readonly ClientErrorCause[];
export type TheirsCause = (typeof THEIRS_CAUSES)[number];

export interface ClientErrorSide {
  ours: boolean;
  cause: ClientErrorCause;
  /** Код ответа, если он есть в тексте (`HTTP 503`, `Ошибка 401`, `http_429`). */
  status?: number;
}

export interface ClientErrorSideInput {
  section: ClientErrorSection;
  message: string;
  /** Пришёл стек или стек компонентов — значит, это краш рендера. */
  hasStack: boolean;
}

// 4xx, которые значат «наш клиент и наш сервер разошлись в контракте»:
// валидация отвергла то, что собрал наш же фронт, метод или тип не те.
// Остальные 4xx — сессия истекла, запись удалена, ссылка протухла, лимит.
const OUR_4XX: ReadonlySet<number> = new Set([400, 405, 415, 422]);

const STATUS = /(?:\bHTTP |Ошибка |\bhttp_)([1-5]\d\d)\b/;
// Тексты движков на устаревший чанк — те же, что ловит
// webapp/src/utils/chunkReload.ts; новый клиент такой отчёт не шлёт вовсе,
// здесь — старые вкладки, открытые до выкладки.
const STALE_CHUNK =
  /Failed to fetch dynamically imported module|error loading dynamically imported module|Importing a module script failed|Loading chunk|Loading CSS chunk|Unable to preload CSS/i;
// Текст движка («Load failed» у Safari) — только целым сообщением или после
// «: »: «account load failed: timeout» — наш текст, а не сеть.
const NETWORK =
  /\bnetwork\b|\bemail_network\b|Нет связи с сервером|(?:^|: |\[)(?:failed to fetch|load failed|networkerror|network request failed)/i;
const TIMEOUT = /\btimeout\b|\bAbortError\b|\bTimeoutError\b/;
const PARSE = /\bparse\b|\bSyntaxError\b/;
// Клиент оказался в невозможном состоянии (`cause: 'invariant'` в репортёре).
const INVARIANT = /: invariant$/;

/** Чистая функция: отчёт → чья сторона и почему. */
export function classifyClientErrorSide(
  input: ClientErrorSideInput,
): ClientErrorSide {
  const { section, message } = input;
  if (section === 'auth') {
    const auth = classifyAuth(message);
    if (auth) return auth;
  }
  if (STALE_CHUNK.test(message)) return { ours: false, cause: 'stale_chunk' };
  const status = STATUS.exec(message);
  if (status) {
    const code = Number(status[1]);
    if (code >= 500) return { ours: true, cause: 'http5xx', status: code };
    return { ours: OUR_4XX.has(code), cause: 'http4xx', status: code };
  }
  if (NETWORK.test(message)) return { ours: false, cause: 'network' };
  if (TIMEOUT.test(message)) return { ours: false, cause: 'timeout' };
  if (PARSE.test(message)) return { ours: true, cause: 'parse' };
  if (INVARIANT.test(message)) return { ours: true, cause: 'invariant' };
  return { ours: true, cause: input.hasStack ? 'crash' : 'unknown' };
}

// Экран неудачного входа: «вход не удался: хост=…, подпись …, <код или текст>»
// (shared/src/host/authFailureReport.ts).
function classifyAuth(message: string): ClientErrorSide | null {
  // Мессенджер открыл сайт без подписи — сломан наш клиент (инцидент 2026-08-08).
  if (message.includes('подпись ПУСТАЯ'))
    return { ours: true, cause: 'auth_signature' };
  // `<провайдер>_disabled` — рубильник в нашем env, вход выключен у всех.
  if (/\b[a-z]+_disabled\b/.test(message))
    return { ours: true, cause: 'auth_config' };
  if (/\bemail_link_expired\b/.test(message))
    return { ours: false, cause: 'auth_user' };
  // `<провайдер>_failed`: колбэк OAuth уже написал error с причиной
  // (oauth-callback.service.ts) — второй сигнал о том же не нужен.
  if (/\b[a-z]+_failed\b/.test(message))
    return { ours: false, cause: 'server_reported' };
  return null;
}

/** Подписи причин для лички и /stats. */
export const CAUSE_LABELS: Record<ClientErrorCause, string> = {
  network: 'обрыв сети у пользователя',
  timeout: 'запрос не дождался ответа',
  http4xx: 'отказ сервера 4xx',
  http5xx: 'сервер ответил 5xx',
  stale_chunk: 'старая вкладка после выкладки',
  auth_user: 'ссылка из письма устарела',
  server_reported: 'дубль серверного алерта о входе',
  parse: 'ответ сервера не разобрался',
  auth_config: 'вход выключен в настройках сервера',
  auth_signature: 'мессенджер открыл сайт без подписи',
  invariant: 'клиент в невозможном состоянии',
  crash: 'краш интерфейса',
  unknown: 'причина в отчёте не указана',
};

/** Подпись причины одного отчёта: с кодом ответа, если он есть. */
export function sideLabel(side: ClientErrorSide): string {
  return side.status
    ? `HTTP ${side.status} (${CAUSE_LABELS[side.cause]})`
    : CAUSE_LABELS[side.cause];
}
