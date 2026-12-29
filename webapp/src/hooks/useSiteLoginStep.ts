import { needsSiteLogin } from '../../../shared/src/account/siteLoginOffer';
import { useAuth } from '../auth/authContext';
import { useHostId } from '../host/useHostId';
import { useAccountData } from '../pages/account/useAccountData';

/**
 * Нужен ли перед установкой приложения шаг «добавь вход» (SiteLoginStep на /install).
 * `none` — путь прежний: способ уже есть, это не Telegram, сессии нет или ответ не пришёл
 * (состояние не выдумываем). Способы входа запрашиваются только в Telegram у вошедшего.
 */
export type SiteLoginNeed = 'none' | 'loading' | 'needed';

export function useSiteLoginStep() {
  const hostId = useHostId();
  const { accessToken, isLoading } = useAuth();
  const telegram = hostId === 'telegram';
  const { providers, loading, error, setError, refresh } = useAccountData(accessToken, telegram && !!accessToken);
  const ids = providers.map((p) => p.provider);
  let need: SiteLoginNeed = 'none';
  if (telegram && (isLoading || loading)) need = 'loading';
  else if (needsSiteLogin({ providers: ids, hostId: telegram ? 'telegram' : 'other' })) need = 'needed';
  return { need, providers: telegram ? ids : [], accessToken, error, setError, refresh };
}
