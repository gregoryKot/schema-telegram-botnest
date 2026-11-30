import { useState } from 'react';
import { useTr } from '../../utils/addressForm';
import { TicketHttpError } from './linkFailModel';
import { SOURCE_TOTP_REQUIRED } from './useMergeConfirm';

// Код 2FA переносимого аккаунта при привязке: поле появляется после 403 source_totp_required.
export function useSourceCode() {
  const tr = useTr();
  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState('');
  /** true — ошибка разобрана здесь; `error` — подсказка, если код уже уходил. */
  const absorb = (e: unknown, sent: boolean, setError: (m: string) => void): boolean => {
    if (!(e instanceof TicketHttpError && e.reason === SOURCE_TOTP_REQUIRED)) return false;
    setNeedCode(true);
    setCode('');
    if (sent) setError(tr('Код не подошёл. Проверь его и попробуй ещё раз.', 'Код не подошёл. Проверьте его и попробуйте ещё раз.'));
    return true;
  };
  return { needCode, code, setCode, absorb };
}
