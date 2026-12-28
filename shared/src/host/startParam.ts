// Параметр запуска (`start_param` Telegram/MAX, `?startapp=` в адресе):
// что он просит открыть. Чистый разбор, одинаковый для обоих фронтендов
// (правило №3). Значение подконтрольно отправителю ссылки, поэтому неизвестное
// не угадывается: оно игнорируется.

export type StartAction =
  | { kind: 'join'; joinKind: 'pair' | 'therapy'; code: string }
  | { kind: 'diaries' | 'tracker' }
  /** Кнопки уведомлений: «Итоги недели» (история, вкладка «Неделя») и «Разобрать момент». */
  | { kind: 'week' | 'case' }
  /** «Задания»; с taskId — сразу это задание (кнопка уведомления о новом задании). */
  | { kind: 'tasks'; taskId?: number }
  /** «Карта себя» (кнопка еженедельного уведомления «Повторы недели»). */
  | { kind: 'selfmap' }
  /** Тест на схемы (уведомление «терапевт просит пройти тест»). */
  | { kind: 'ysq' }
  /** Вход на сайт через MAX: сверка кода билета на /auth/confirm. */
  | { kind: 'login'; code: string };

const JOIN_PREFIXES: ReadonlyArray<['pair' | 'therapy', string]> = [
  ['pair', 'pair_'],
  ['therapy', 'therapy_'],
];

/** Параметры без аргумента: значение совпадает с именем действия. */
const PLAIN = [
  'diaries',
  'tracker',
  'ysq',
  'tasks',
  'selfmap',
  'week',
  'case',
] as const;

const TASK_PREFIX = 'tasks_';
const LOGIN_PREFIX = 'login_';

/** Ссылка входа на сайт через MAX: мини-приложение откроет сверку этого кода. */
export function maxLoginLink(bot: string, code: string): string {
  return `https://max.ru/${encodeURIComponent(bot)}?startapp=${LOGIN_PREFIX}${code}`;
}

export function parseStartParam(
  raw: string | null | undefined,
): StartAction | null {
  if (!raw) return null;
  for (const [joinKind, prefix] of JOIN_PREFIXES) {
    if (raw.startsWith(prefix)) {
      const code = raw.slice(prefix.length);
      return code ? { kind: 'join', joinKind, code } : null;
    }
  }
  const plain = PLAIN.find((k) => k === raw);
  if (plain) return { kind: plain };
  if (raw.startsWith(LOGIN_PREFIX)) {
    // Алфавит и длина — как у кода билета (src/auth/login-ticket/ticket-user-code.ts).
    const code = raw.slice(LOGIN_PREFIX.length);
    return /^[A-HJKMNP-Z2-9]{8}$/.test(code) ? { kind: 'login', code } : null;
  }
  if (raw.startsWith(TASK_PREFIX)) {
    // Только целое положительное число: «tasks_1e3», «tasks_-1» — мусор.
    const id = raw.slice(TASK_PREFIX.length);
    return /^[1-9]\d{0,9}$/.test(id)
      ? { kind: 'tasks', taskId: Number(id) }
      : null;
  }
  return null;
}

/** Ключи адреса, которыми сайт принимает параметр запуска. */
export const LAUNCH_KEYS = ['startapp', 'start_param'] as const;

/**
 * Параметр запуска из строки адреса (`?startapp=…`). Внутри Telegram и MAX
 * кнопка уведомления (web_app) открывает адрес как есть: `start_param` хоста
 * пуст, и ссылка `/today?startapp=tasks` работает только через этот разбор.
 */
export function urlStartParam(search?: string): string | null {
  const s =
    search ?? (typeof window === 'undefined' ? '' : window.location.search);
  const q = new URLSearchParams(s);
  return q.get(LAUNCH_KEYS[0]) ?? q.get(LAUNCH_KEYS[1]);
}
