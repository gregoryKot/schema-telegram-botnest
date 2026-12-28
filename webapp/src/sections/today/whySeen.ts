import { readLocal, writeLocal } from '../../../../shared/src/utils/safeLocalStorage';
import { notifyPrefsChanged } from '../../utils/uiPrefsSync';

// Флаг «экран первого входа с путём пройден»: в prefs пользователя (SYNCED_PREF_KEYS, белый список —
// src/api/ui-prefs.sanitize.ts), чтобы новичок не увидел его второй раз на другом устройстве.
export const WHY_SEEN_KEY = 'why_seen_v1';

export function isWhySeen(): boolean {
  return readLocal(WHY_SEEN_KEY) === '1';
}

export function markWhySeen(): void {
  writeLocal(WHY_SEEN_KEY, '1');
  notifyPrefsChanged();
}
