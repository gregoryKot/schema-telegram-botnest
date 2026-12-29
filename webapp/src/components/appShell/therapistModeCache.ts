import { readLocal, writeLocal } from '../../../../shared/src/utils/safeLocalStorage';
import { THERAPIST_MODE_KEY } from '../../utils/storageKeys';

// Единственный писатель кэша стартового режима сайта ('1' — кабинет, '0' — клиент):
// зеркало серверного therapistMode (api.setTherapistView / api.getUserFlags).
// Остальные места зовут cacheTherapistMode, а не localStorage.setItem напрямую.

export function cacheTherapistMode(on: boolean): void {
  writeLocal(THERAPIST_MODE_KEY, on ? '1' : '0');
}

/** Режим страницы, общей для обоих домов («Вход и защита»): по адресу его не узнать. */
export const cachedTherapistMode = (): boolean => readLocal(THERAPIST_MODE_KEY) === '1';
