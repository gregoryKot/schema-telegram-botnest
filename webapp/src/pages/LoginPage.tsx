import { fetchWithTimeout } from '../../../shared/src/api/fetchWithTimeout';
import { useEffect, useState } from 'react';
import { Navigate, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../auth/authContext';
import { getHost } from '../../../shared/src/host';
import { useAuthFailureReport } from '../../../shared/src/host/authFailureReport';
import { reportClientError } from '../api';
import { LoginProviderButtons } from './login/LoginProviderButtons';
import { LoginShell } from './login/LoginShell';
import { PaperAlert } from '../components/paper/PaperAlert';
import { LoginFormerNote, LoginTelegramNote } from './login/LoginFormerNote';
import { TelegramRetry } from './login/TelegramRetry';
import { LoginConsentCheck, LoginConsentNote } from './login/LoginConsentNote';
import { exchangeErrorText, exchangeThrownText } from './login/exchangeError';
import { hasAuthSeen } from '../../../shared/src/auth/authSeen';
import { ACCOUNT_DELETED_TEXT, useAccountDeletedNotice } from '../../../shared/src/account/accountDeletion';
import { forgetLoginConsent, rememberLoginConsent } from '../auth/loginConsent';
import { CONSENT_VERSION } from '../../../shared/src/onboarding/consents';
import { useAfterLoginPath } from '../auth/returnTo';
import { useTr } from '../utils/addressForm';
import '../styles/auth-login.css';

export function LoginPage() {
  const { isAuthenticated, firstLogin, setAccessToken } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const afterLogin = useAfterLoginPath(); // адрес, с которого увели на вход (E14)
  // Вход каждый раз с пустой галочкой: согласие — действие этого входа, а не прошлого визита.
  const [consented, setConsented] = useState(false);
  useEffect(() => { forgetLoginConsent(); }, []);
  const setConsent = (v: boolean) => {
    setConsented(v);
    if (v) rememberLoginConsent(CONSENT_VERSION);
    else forgetLoginConsent();
  };
  const tr = useTr();
  // В5: после провала OAuth AuthCallback уводит сюда с ?error=no_token (читаем один раз).
  const [error, setError] = useState<string | null>(() =>
    new URLSearchParams(location.search).get('error') === 'no_token'
      ? // Безлично: до входа форма — лишь догадка из кэша (LoginRoute).
        'Вход не получился: окно входа закрылось раньше времени. Можно попробовать ещё раз.'
      : null,
  );
  // Сбой — у кнопок входа, выше сгиба (b26: на 390 стоял ниже согласия).
  const errorAlert = error ? <PaperAlert title={error} sign="cup" className="al-alert" /> : null;
  const isTelegramContext = !!getHost().sessionExchange();
  const deleted = useAccountDeletedNotice(); // сразу после удаления — не «вход устарел» (К2)

  useEffect(() => {
    if (isAuthenticated) navigate(afterLogin(), { replace: true });
  }, [isAuthenticated, navigate, afterLogin]);

  const [miniAppLoading, setMiniAppLoading] = useState(false);
  const enter = (accessToken: string, expiresIn: number) => {
    setAccessToken(accessToken, expiresIn);
    navigate(afterLogin(), { replace: true });
  };
  // Сломанный вход обязан быть слышен нам, а не только виден пользователю
  // (инцидент 2026-08-08). Парная правка к AppErrorScreen мини-аппа; отчёт
  // уходит и для обычного веб-логина.
  useAuthFailureReport(
    reportClientError,
    error
      ? {
          hostId: getHost().id,
          signaturePresent: isTelegramContext
            ? ((getHost().sessionExchange()?.body.initData as string) ?? '') !== ''
            : true,
          error,
        }
      : null,
  );
  const retryTelegramAuth = async () => {
    setMiniAppLoading(true);
    setError(null);
    try {
      const exchange = getHost().sessionExchange();
      if (!exchange) { setError('initData недоступен'); return; }
      const res = await fetchWithTimeout(exchange.path, {
        method: 'POST',
        credentials: 'include',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(exchange.body),
      });
      if (res.status === 409) { window.location.reload(); return; } // MAX: вопрос первого входа задаст запуск (AuthProvider)
      if (!res.ok) { setError(await exchangeErrorText(res)); return; }
      const { accessToken, expiresIn } = await res.json() as { accessToken: string; expiresIn: number };
      enter(accessToken, expiresIn);
    } catch (e) {
      setError(exchangeThrownText(e));
    } finally {
      setMiniAppLoading(false);
    }
  };

  if (firstLogin) return <Navigate to="/today" replace />; // вопрос первого входа в MAX рисует RequireAuth
  if (isTelegramContext) return <TelegramRetry loading={miniAppLoading} error={error} onRetry={retryTelegramAuth} />;

  return (
    <LoginShell>
      <div className="ds-eyebrow">Вход</div>
      <h1 className="al-title">Всё по схеме</h1>
      {/* Новичку и человеку с истёкшей сессией нужно сказать разное. */}
      <p className="al-sub" role={deleted ? 'status' : undefined}>
        {deleted ? ACCOUNT_DELETED_TEXT : hasAuthSeen()
          ? 'Вход устарел — данные на месте, нужно войти заново'
          : tr('Войди, чтобы продолжить. Регистрация не нужна', 'Войдите, чтобы продолжить. Регистрация не нужна')}
      </p>

      {errorAlert}
      <LoginConsentCheck checked={consented} onChange={setConsent} />
      <LoginProviderButtons onSession={enter} consented={consented} />

      <LoginTelegramNote />

      <LoginFormerNote />

      <LoginConsentNote />

      {/* Проект бесплатный — ненавязчивая точка поддержки на первом экране */}
      <p className="al-note">
        Проект бесплатный <a href="/donate">поддержать</a>
      </p>
    </LoginShell>
  );
}
