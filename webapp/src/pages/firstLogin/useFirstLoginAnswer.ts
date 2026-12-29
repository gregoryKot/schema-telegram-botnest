import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { fetchWithTimeout } from '../../../../shared/src/api/fetchWithTimeout';
import { humanizeThrown, readHumanError } from '../../../../shared/src/api/humanizeError';
import { reportClientError } from '../../api';
import { useAuth } from '../../auth/authContext';
import { forgetLoginConsent } from '../../auth/loginConsent';
import { API_BASE } from '../../utils/apiBase';

export type FirstLoginVia = 'vk' | 'yandex' | 'max';
export type FirstLoginStep = 'ask' | 'telegram' | 'gone';
type Answer = 'new' | 'telegram';
interface AnswerResponse { next: string | null; accessToken?: string; expiresIn?: number }

const FAILED = 'Ответ не отправился';

/**
 * Ответ на «Первый раз здесь?» (сервер: src/auth/first-login/). Личность — в httpOnly-куке, фронт шлёт
 * только ответ. «Впервые» оставляет отметку согласия кабинету, «есть в Telegram» её стирает: входа не было.
 */
export function useFirstLoginAnswer(via: FirstLoginVia) {
  const { setAccessToken } = useAuth();
  const navigate = useNavigate();
  const [step, setStep] = useState<FirstLoginStep>('ask');
  const [busy, setBusy] = useState<Answer | null>(null);
  const [error, setError] = useState<string | null>(null);

  const send = async (answer: Answer) => {
    if (busy) return;
    setBusy(answer);
    setError(null);
    try {
      const res = await fetchWithTimeout(`${API_BASE}/api/auth/first-login`, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ answer }),
      });
      if (res.status === 410) { setStep('gone'); return; }
      if (!res.ok) {
        throw new Error((await readHumanError(res, FAILED)).message);
      }
      const data = (await res.json()) as AnswerResponse;
      if (answer === 'telegram') { forgetLoginConsent(); setStep('telegram'); return; }
      if (data.accessToken) setAccessToken(data.accessToken, data.expiresIn ?? 0);
      // В MAX экран стоит на месте кабинета: с токеном его сменит сам кабинет и разберёт ссылку запуска.
      if (via !== 'max' || !data.accessToken) void navigate(data.next ?? '/login', { replace: true });
    } catch (e) {
      setError(humanizeThrown(e, FAILED));
      reportClientError({ message: 'first login answer failed', section: 'auth.first', error: e });
    } finally {
      setBusy(null);
    }
  };
  return { step, busy, error, send };
}
