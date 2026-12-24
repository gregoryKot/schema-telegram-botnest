// Отметка «этот контейнер уже входил»: экран входа отличает новичка от умершей сессии. Пер-контейнер (PWA и
// вкладка раздельно); только факт, личных данных в localStorage нет.
import { readLocal, removeLocal, writeLocal } from '../utils/safeLocalStorage';

const KEY = 'auth_seen';

export function markAuthSeen(): void {
  writeLocal(KEY, '1');
}

/** true — в этом контейнере вход уже удавался, значит сессия истекла. */
export function hasAuthSeen(): boolean {
  return readLocal(KEY) === '1';
}

/** Выход — это осознанное действие, а не авария: отметку снимаем. */
export function clearAuthSeen(): void {
  removeLocal(KEY);
}
