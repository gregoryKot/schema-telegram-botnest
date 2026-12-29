import { readLocal } from '../../../../shared/src/utils/safeLocalStorage';
import { THERAPIST_MODE_KEY } from '../../../../shared/src/utils/storageKeys';

// Куда ведёт «← Назад» на /account с телефона — в дом режима, из которого пришли (лист настроек → «Аккаунт и
// способы входа», #902). Флаг режима пишут useBootstrapLoad и switchTherapistMode: '1' — кабинет, иначе клиент.
export function accountBackPath(flag: string | null): string {
  return flag === '1' ? '/cabinet' : '/today';
}

// То же по флагу из localStorage: ключ общий с писателями — THERAPIST_MODE_KEY.
export const accountBackPathFromStorage = () => accountBackPath(readLocal(THERAPIST_MODE_KEY));
