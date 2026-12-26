// Параметр запуска (`start_param` Telegram/MAX, `?startapp=` в адресе):
// что он просит открыть. Чистый разбор, одинаковый для обоих фронтендов
// (правило №3). Значение подконтрольно отправителю ссылки, поэтому неизвестное
// не угадывается: оно игнорируется.
import { readLocal, removeLocal, writeLocal } from '../utils/safeLocalStorage';

export type StartAction =
  | { kind: 'join'; joinKind: 'pair' | 'therapy'; code: string }
  | { kind: 'diaries' }
  | { kind: 'tracker' }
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
  if (raw === 'diaries') return { kind: 'diaries' };
  if (raw === 'tracker') return { kind: 'tracker' };
  if (raw === 'ysq') return { kind: 'ysq' };
  if (raw === 'tasks') return { kind: 'tasks' };
  if (raw === 'selfmap') return { kind: 'selfmap' };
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

// Ссылка, открытая без входа: сайт уводит на /login и теряет адрес, а ссылка
// из письма приходит новой вкладкой. Параметр ждёт входа здесь — в
// localStorage, чтобы пережить и вкладку письма; час — с запасом к сроку ссылки
// из письма (30 минут), дальше ссылка считается брошенной.
export const PENDING_LAUNCH_KEY = 'launch_param_pending';
const PENDING_TTL_MS = 3_600_000;

// Приглашение (pair_/therapy_) ждёт не входа, а ответа человека: закрытая без
// ответа вкладка его не теряет. Свой ключ — чтобы ссылка на задание его не
// затёрла; срок — срок самого кода (сверка — therapy-invite-code.parity.spec.ts).
export const PENDING_INVITE_KEY = 'launch_invite_pending';
export const PENDING_INVITE_TTL_MS = 7 * 24 * 3_600_000;

/** `shown` — приглашение уже досталось вошедшему, следующему за устройством оно чужое. */
interface PendingParam {
  raw: string;
  at: number;
  shown?: boolean;
}

function readPending(
  key: string,
  ttl: number,
  now: number,
): PendingParam | null {
  const stored = readLocal(key);
  if (stored === null) return null;
  try {
    const p = JSON.parse(stored) as Partial<PendingParam> | null;
    if (typeof p?.raw !== 'string' || typeof p.at !== 'number') return null;
    return now - p.at <= ttl
      ? { raw: p.raw, at: p.at, shown: p.shown === true }
      : null;
  } catch {
    return null; // битая запись — ссылки нет, гадать не о чем
  }
}

const writeInvite = (p: PendingParam) =>
  writeLocal(PENDING_INVITE_KEY, JSON.stringify(p));

/** Запомнить параметр из адреса до входа. Параметра нет — ничего не трогаем. */
export function rememberLaunchParam(search: string, now = Date.now()): void {
  const raw = urlStartParam(search);
  const action = parseStartParam(raw);
  if (!raw || !action) return;
  if (action.kind === 'join') writeInvite({ raw, at: now });
  else writeLocal(PENDING_LAUNCH_KEY, JSON.stringify({ raw, at: now }));
}

/** Забрать отложенный параметр (один раз): после чтения он стирается. */
export function takeLaunchParam(now = Date.now()): string | null {
  const pending = readPending(PENDING_LAUNCH_KEY, PENDING_TTL_MS, now);
  removeLocal(PENDING_LAUNCH_KEY);
  return pending?.raw ?? null;
}

/** Приглашение дошло до вошедшего: хранить до ответа. Не приглашение — ничего не трогаем. */
export function keepInvite(raw: string | null, now = Date.now()): void {
  if (raw && parseStartParam(raw)?.kind === 'join')
    writeInvite({ raw, at: now, shown: true });
}

/** Приглашение без ответа — показать вошедшему. Чтение его не стирает. */
export function showInvite(now = Date.now()): string | null {
  const invite = readPending(PENDING_INVITE_KEY, PENDING_INVITE_TTL_MS, now);
  if (!invite) {
    forgetInvite();
    return null;
  }
  if (!invite.shown) writeInvite({ ...invite, shown: true });
  return invite.raw;
}

/** Человек ответил на приглашение: доступ открыт или отказ. */
export function forgetInvite(): void {
  removeLocal(PENDING_INVITE_KEY);
}

/** Смена человека за устройством: показанное прежнему стереть, ждущее входа оставить. */
export function forgetShownInvite(): void {
  if (readPending(PENDING_INVITE_KEY, Infinity, 0)?.shown) forgetInvite();
}
