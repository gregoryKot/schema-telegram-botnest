import { readLocal, removeLocal, writeLocal } from '../../../../shared/src/utils/safeLocalStorage';

// Форма обращения сохранена на сервере (по ответу настроек). Кэш показа `address_form` не годится:
// он меняется по нажатию, ещё до сохранения.
const KEY = 'address_form_saved';

export const isAddressFormSaved = (): boolean => readLocal(KEY) === '1';

export function setAddressFormSaved(saved: boolean): void {
  if (saved) writeLocal(KEY, '1');
  else removeLocal(KEY);
}
