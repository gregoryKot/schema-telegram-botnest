import { fetchWithTimeout } from '../../../../shared/src/api/fetchWithTimeout';
import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { clearApiCache } from '../../../../shared/src/api/apiCache';
import { useAuth } from '../../auth/authContext';
import { useTr } from '../../utils/addressForm';
import { codeRejectedText } from './codeRejectedText';
import { humanizeThrown, isTimeoutError, readHumanError } from '../../../../shared/src/api/humanizeError';

const API_BASE = (import.meta.env.VITE_API_URL as string | undefined) ?? '';
const MERGE_FAILED = 'Не получилось объединить аккаунты';
// 403 merge/ticket-approve: нужен TOTP поглощаемого аккаунта (src/auth/merge-confirm.ts).
export const SOURCE_TOTP_REQUIRED = 'source_totp_required';

// Подтверждение объединения аккаунтов: запрос, второй фактор второго аккаунта,
// состояние кнопки. Вынесено из MergePage (правило №10: страница у потолка).
export function useMergeConfirm(token: string) {
  const navigate = useNavigate();
  const { accessToken, setAccessToken } = useAuth();
  const tr = useTr();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [needCode, setNeedCode] = useState(false);
  const [code, setCode] = useState('');

  const confirm = async () => {
    setBusy(true);
    setError(null);
    const sentCode = needCode ? code.trim() : '';
    try {
      const res = await fetchWithTimeout(`${API_BASE}/api/auth/merge`, {
        method: 'POST',
        // refresh-кука (path=/api/auth) — доказательство, что это тот самый
        // аккаунт: сервер не принимает merge-токен от анонима (A2).
        credentials: 'include',
        headers: {
          'Content-Type': 'application/json',
          'x-requested-with': 'webapp',
          ...(accessToken ? { Authorization: `Bearer ${accessToken}` } : {}),
        },
        body: JSON.stringify(sentCode ? { token, code: sentCode } : { token }),
      });
      if (!res.ok) {
        const body = await readHumanError(res, MERGE_FAILED);
        if (res.status === 403 && body.reason === SOURCE_TOTP_REQUIRED) {
          // Первый отказ — просто поле; повторный (код уходил) — «код не подошёл».
          setNeedCode(true);
          setCode('');
          setBusy(false);
          if (sentCode) setError(codeRejectedText(tr));
          return;
        }
        throw new Error(body.message);
      }
      const { accessToken: next, expiresIn } = await res.json() as { accessToken: string; expiresIn: number };
      setAccessToken(next, expiresIn);
      // Данные другого аккаунта переехали на текущий userId — старый кеш
      // (списки без перенесённых записей) обязан уйти вместе с ним.
      clearApiCache();
      navigate('/account', { replace: true });
    } catch (e) {
      // Ответа не дождались, а сервер мог успеть объединить — повтор вслепую не предлагаем.
      setError(isTimeoutError(e) ? tr(
        'Сервер не ответил вовремя. Объединение могло уже пройти — проверь «Аккаунт», прежде чем повторять',
        'Сервер не ответил вовремя. Объединение могло уже пройти — проверьте «Аккаунт», прежде чем повторять',
      ) : humanizeThrown(e, MERGE_FAILED));
      setBusy(false);
    }
  };

  return { busy, error, needCode, code, setCode, confirm };
}
