// Параметр запуска, который ждёт: ссылка — входа, приглашение — ответа человека.
// Разбор самого параметра — startParam.ts; ключи пишет только этот модуль.
import { readLocal, removeLocal, writeLocal } from '../utils/safeLocalStorage';
import { parseStartParam, urlStartParam } from './startParam';

// Ссылка, открытая без входа: сайт уводит на /login и теряет адрес, а ссылка
// из письма приходит новой вкладкой. Параметр ждёт входа здесь — в
// localStorage, чтобы пережить и вкладку письма; час — с запасом к сроку ссылки
// из письма (30 минут), дальше ссылка считается брошенной.
export const PENDING_LAUNCH_KEY = 'launch_param_pending';
const PENDING_TTL_MS = 3_600_000;

// Приглашение (pair_/therapy_) ждёт ответа человека, а не чтения; свой ключ — чтобы
// ссылка на задание его не затёрла. Срок — срок кода (therapy-invite-code.parity.spec.ts).
export const PENDING_INVITE_KEY = 'launch_invite_pending';
export const PENDING_INVITE_TTL_MS = 7 * 24 * 3_600_000;
// Чьё приглашение до входа — неизвестно: на общем устройстве неделя велика.
const UNSEEN_INVITE_TTL_MS = 24 * 3_600_000;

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
  if (!invite || (!invite.shown && now - invite.at > UNSEEN_INVITE_TTL_MS)) {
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
