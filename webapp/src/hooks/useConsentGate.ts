import { useCallback, useEffect, useRef, useState } from 'react';
import { api, reportClientError } from '../api';
import { takeLoginConsent } from '../auth/loginConsent';
import { setConsentConfirmed } from './consentSeen';
import { CONSENT_VERSION } from '../../../shared/src/onboarding/consents';

// `renew` — согласие есть, но на старую редакцию текста: экран спрашивает заново, без приветствия.
export type ConsentState = 'checking' | 'needed' | 'renew' | 'done';

// Согласие — действие человека. Экран показывается, пока на сервере нет согласия на ТЕКУЩУЮ
// редакцию (CONSENT_VERSION). Тихо принимаем только то, что человек отметил галочкой на экране
// входа сайта (`auth/loginConsent`) и притом на эту же редакцию; сам показ текста согласием не считается.
// Сбой проверки не запирает кабинет (у кого согласие есть, экран не нужен), а уходит отчётом (№14).
export function useConsentGate() {
  const [state, setState] = useState<ConsentState>('checking');
  const [failed, setFailed] = useState(false);
  const alive = useRef(false); // после выхода ответ прежнего человека отметку не ставит

  useEffect(() => {
    alive.current = true;
    const finish = (s: ConsentState) => { if (alive.current) setState(s); };
    const answer = (s: ConsentState) => { if (alive.current) setConsentConfirmed(s === 'done'); finish(s); }; // ответ сервера, а не сбой
    api.getDisclaimer()
      .then(async (d) => {
        const given = takeLoginConsent(); // отметка одноразовая — в любом исходе успешного GET
        if (d.accepted && d.version === CONSENT_VERSION) return answer('done');
        const ask = () => answer(d.accepted ? 'renew' : 'needed');
        if (given !== CONSENT_VERSION) return ask();
        // Отметка с входа не записалась — согласия на сервере нет, значит спрашиваем окном.
        await api.acceptDisclaimer(CONSENT_VERSION).then(() => answer('done'), (e: unknown) => {
          reportClientError({ message: 'consent gate: согласие с входа не записалось', section: 'appshell.bootstrap', error: e });
          ask();
        });
      })
      .catch((e: unknown) => {
        reportClientError({ message: 'consent gate: проверка согласий не удалась', section: 'appshell.bootstrap', error: e });
        finish('done');
      });
    return () => { alive.current = false; };
  }, []);

  const accept = useCallback(async () => {
    setFailed(false);
    try {
      await api.acceptDisclaimer(CONSENT_VERSION);
      if (!alive.current) return false;
      setConsentConfirmed(true);
      setState('done');
      return true;
    } catch {
      setFailed(true);
      return false;
    }
  }, []);

  return { state, accept, failed };
}
