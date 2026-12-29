import { useEffect, useRef } from 'react';
import { AddHomeScreenButton } from '../../../../shared/src/host/AddHomeScreenButton';
import { LOGIN_METHOD_OFFER_EVENT } from '../../../../shared/src/analytics/accountLogin';
import { INSTALL_PAGE_PATH } from '../../../../shared/src/host/homeScreen';
import { api } from '../../api';
import { PaperAlert } from '../../components/paper/PaperAlert';
import { FrameLinkHint } from '../account/FrameLinkHint';
import { useFrameLinkGuard } from '../account/useFrameLinkGuard';
import { useProviderActions } from '../account/useProviderActions';
import { useTr } from '../../utils/addressForm';
import { InstallFrame } from './InstallFrame';

const track = (action: 'install_shown' | 'install_open') => api.trackEvent(LOGIN_METHOD_OFFER_EVENT, { action });

/**
 * Шаг перед установкой в Telegram: в приложении через Telegram не войти, и без VK ID или Яндекс ID человек
 * попал бы в новый пустой аккаунт. После привязки возврат сюда же — уже к «Открыть в браузере».
 */
export function SiteLoginStep({ accessToken, refresh, error, setError, href }: {
  accessToken: string | null; refresh: () => Promise<void>;
  error: string | null; setError: (m: string | null) => void; href: string;
}) {
  const tr = useTr();
  const actions = useProviderActions(accessToken, refresh, setError, INSTALL_PAGE_PATH);
  const go = (link: () => Promise<void>) => () => { track('install_open'); void link(); };
  const { link, hint } = useFrameLinkGuard({ vk: go(actions.linkVk), yandex: go(actions.linkYandex) });
  const shown = useRef(false);
  useEffect(() => {
    if (shown.current) return;
    shown.current = true;
    track('install_shown');
  }, []);

  return (
    <InstallFrame
      title={tr('Сначала добавь вход', 'Сначала добавьте вход')}
      lead={tr(
        'В приложение не войти через Telegram, только через VK ID или Яндекс ID. Добавь один из них, и в приложении будут те же записи, что здесь.',
        'В приложение не войти через Telegram, только через VK ID или Яндекс ID. Добавьте один из них, и в приложении будут те же записи, что здесь.',
      )}
    >
      {error && <PaperAlert title={error} text={tr('Попробуй ещё раз.', 'Попробуйте ещё раз.')} />}
      <button type="button" className="ds-btn ds-btn--lg ip-cta" onClick={link('vk')}>Добавить VK ID</button>
      <button type="button" className="ds-btn ds-btn--lg ds-btn--secondary ip-cta" onClick={link('yandex')}>Добавить Яндекс ID</button>
      {hint && <FrameLinkHint {...hint} />}
      <AddHomeScreenButton href={href} className="ds-link ip-skip">Установить без этого шага</AddHomeScreenButton>
      <p className="ip-note ip-note--center">Без него в приложении откроется пустой аккаунт.</p>
    </InstallFrame>
  );
}
