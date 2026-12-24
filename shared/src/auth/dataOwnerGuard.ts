// Аккаунт в контейнере меняется и без выхода: владельца (`sub` токена, не id пользователя площадки) сверяем
// при каждой сессии, чужой локальный контент чистим — иначе он уезжает в аккаунт другого.
import { clearLocalData } from './clearLocalData';
import { markAuthSeen } from './authSeen';
import { readLocal, writeLocal } from '../utils/safeLocalStorage';
import { base64UrlToText } from '../utils/base64url';

export const DATA_OWNER_KEY = 'data_owner_id';

/** userId из `sub` JWT без проверки подписи: подпись проверяет сервер, здесь
 *  нужен лишь ярлык «чьи это данные». Не токен или нет `sub` → null. */
export function tokenSubject(token: string): string | null {
  try {
    const payload = token.split('.')[1];
    if (!payload) return null;
    const sub = (JSON.parse(base64UrlToText(payload)) as { sub?: unknown }).sub;
    return typeof sub === 'string' || typeof sub === 'number'
      ? String(sub)
      : null;
  } catch {
    return null; // битый токен — владельца не знаем, не гадаем
  }
}

/** true — данные прежнего владельца стёрты. Не было владельца или он тот же —
 *  ничего не трогаем (первый запуск не должен стирать то, что уже лежит). */
export function ensureDataOwner(serverUserId: string): boolean {
  if (!serverUserId) return false;
  const stored = readLocal(DATA_OWNER_KEY);
  const changed = !!stored && stored !== serverUserId;
  if (changed) clearLocalData();
  if (stored !== serverUserId) writeLocal(DATA_OWNER_KEY, serverUserId);
  return changed;
}

/** Сокращение для точек, где в контейнер попадает токен сессии. */
export function ensureDataOwnerForToken(token: string): boolean {
  const sub = tokenSubject(token);
  return sub ? ensureDataOwner(sub) : false;
}

/** «Сессия жива» для обоих фронтендов: сначала проверка владельца данных (чужие
 *  стираются, в том числе отметка входа), затем отметка «вход удавался». Порядок
 *  важен — обратный стёр бы только что поставленную отметку. */
export function markSessionStarted(token: string): void {
  ensureDataOwnerForToken(token);
  markAuthSeen();
}
