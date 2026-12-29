import { readLocal, removeLocal, writeLocal } from '../../../shared/src/utils/safeLocalStorage';
import { CONSENT_VERSION } from '../../../shared/src/onboarding/consents';

// Сервер подтвердил согласие на эту редакцию: в следующий заход кабинет открывается, не дожидаясь
// проверки. Источник правды — сервер: проверка идёт всё равно, ответ «согласия нет» снимает отметку.
const KEY = 'consent_version_ok';

export const isConsentConfirmed = (): boolean => readLocal(KEY) === CONSENT_VERSION;

export function setConsentConfirmed(ok: boolean): void {
  if (ok) writeLocal(KEY, CONSENT_VERSION);
  else removeLocal(KEY);
}
