import { useEffect } from 'react';
import { normalizeUserCode } from '../../../shared/src/auth/userCodeEntry';
import { readLocal, removeLocal, writeLocal } from '../../../shared/src/utils/safeLocalStorage';

// Код билета, выписанного установленным приложением этого браузера. Если
// вход прошёл в браузере с тем же хранилищем (Android, ПК), экран сверки
// узнаёт свой билет: чужой код в наш localStorage подставить нельзя.
const KEY = 'pending_login_ticket';
const TTL_MS = 10 * 60 * 1000; // билет живёт 5 минут — запас на медленный вход

export function rememberPendingTicket(code: string, now = Date.now()): void {
  writeLocal(KEY, `${normalizeUserCode(code)}:${now}`);
}

export function forgetPendingTicket(): void {
  removeLocal(KEY);
}

/** Билет с этим кодом выписан здесь же и ещё свеж. */
export function isOwnPendingTicket(code: string, now = Date.now()): boolean {
  const [saved, at] = (readLocal(KEY) ?? '').split(':');
  const age = now - Number(at);
  return !!code && !!saved && age >= 0 && age < TTL_MS && saved === normalizeUserCode(code);
}

/** Запомнить код ждущего билета (null — билета нет). */
export function useRememberPendingTicket(code: string | null): void {
  useEffect(() => {
    if (code) rememberPendingTicket(code);
  }, [code]);
}
