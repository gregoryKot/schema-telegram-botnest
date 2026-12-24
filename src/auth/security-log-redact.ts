// Секреты из аудит-события вычищаются по БЕЛОМУ списку (.error() уходит и в DM): новое поле по умолчанию
// `[redacted]`; сверка с call sites (security-log-redact.spec.ts) краснеет на незарегистрированном и протухшем.

/**
 * Поля, разрешённые к выводу в аудит-лог и в DM админу.
 *
 * Не «безобидные вообще», а «безобидные настолько, насколько уже допущено
 * остальным аудит-следом»: userId/ip/telegramId — это и есть предмет записи,
 * без них событие бесполезно.
 *
 * Добавляешь поле на call site — добавляй строку сюда в том же PR, иначе
 * спек покажет, что значение уехало в `[redacted]`. Секрет (подпись, код,
 * токен, verifier) в аудит-событие не кладётся вообще: для него есть
 * производные — `reason`, `hash`-свободный `host`, счётчики.
 */
export const LOGGABLE_FIELDS: ReadonlySet<string> = new Set([
  // ─── Кто: владельцы и участники события ───────────────────────────────
  'userId',
  'telegramId',
  'target', // merge: куда переносим
  'source', // merge: откуда
  'targetId',
  'sourceId',
  'shownTo', // билет входа: кому показали карточку
  'actor', // билет входа: кто нажал
  'adminId',
  'requestId',
  'family', // id семьи refresh-токенов (не токен: по нему нечего предъявить)

  // ─── Откуда: контекст запроса ─────────────────────────────────────────
  'ip',
  'ua', // user-agent, уже обрезанный на call site
  'host', // площадка мини-аппа (telegram/max)
  'endpoint',
  'path', // уже без query: req.path, не req.url
  'route',
  'provider', // google/telegram/vk — имя площадки, не креденшел

  // ─── Что именно: классификация события ────────────────────────────────
  'event',
  'reason',
  'role',
  'intent',
  'step',
  'hint', // статическая подсказка автора кода, не данные пользователя

  // ─── Счётчики и флаги ─────────────────────────────────────────────────
  'suppressed',
  'suppressedSinceLastAlert',
  'sourceLive',
  'targetLive',

  // ─── Свободный текст — осознанно, обрезанный на call site ─────────────
  // `summary` — квалификация из заявки терапевта: админу она и так уходит
  // plaintext'ом отдельным письмом (therapist-request.service.ts), прятать
  // её в аудит-следе того же события смысла нет.
  'summary',
  // `detail` — готовый человеческий текст про конфликт подписок при merge
  // (деньги, разбирается руками): без него DM не на что смотреть.
  'detail',
]);

/** Глубина, дальше которой вложенное значение не разбирается, а глушится. */
const MAX_DEPTH = 3;

const REDACTED = '[redacted]';

const isPlainObject = (v: unknown): v is Record<string, unknown> => {
  if (typeof v !== 'object' || v === null) return false;
  const proto = Object.getPrototypeOf(v) as object | null;
  return proto === Object.prototype || proto === null;
};

/** JSON.stringify бросает на bigint — приводим к строке, как было. */
const plainValue = (v: unknown, depth: number): unknown => {
  if (typeof v === 'bigint') return v.toString();
  if (depth >= MAX_DEPTH)
    return isPlainObject(v) || Array.isArray(v) ? REDACTED : v;
  if (Array.isArray(v)) return v.map((item) => plainValue(item, depth + 1));
  // Белый список действует на ЛЮБОЙ глубине: секрет, вложенный в разрешённое
  // поле (`detail: { hash: … }`), — тот же класс, что секрет под чужим именем.
  if (isPlainObject(v)) return redactAt(v, depth + 1);
  return v;
};

const redactAt = (
  data: Record<string, unknown>,
  depth: number,
): Record<string, unknown> => {
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) {
    out[k] = LOGGABLE_FIELDS.has(k) ? plainValue(v, depth) : REDACTED;
  }
  return out;
};

/** Данные аудит-события, пригодные к выводу в лог и в DM админу. */
export function redactSecurityLogData(
  data: Record<string, unknown>,
): Record<string, unknown> {
  return redactAt(data, 0);
}
