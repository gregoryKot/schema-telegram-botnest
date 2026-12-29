import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { useAuth } from '../auth/authContext';
import { useTr } from '../utils/addressForm';
import { Limits } from '../components/art/NeedArt';
import { OfflineBanner } from '../components/OfflineBanner';
import { useIsOffline } from '../hooks/useIsOffline';
import { PaperAlert } from '../components/paper/PaperAlert';
import { TherapistRoleGroup } from './account/TherapistRoleGroup';
import { TwoFactorSection } from './account/TwoFactorSection';
import { AccountLinkSection } from './account/AccountLinkSection';
import { SignInMethods } from './account/SignInMethods';
import { EmailLettersGroup } from './account/EmailLettersGroup';
import { SiteLoginHint } from './account/SiteLoginHint';
import { AccountFooter } from './account/AccountFooter';
import { GroupSkeleton } from './account/GroupSkeleton';
import { accountInitials } from './account/accountMethods';
import { emailLinkNotice } from './account/emailLinkNotice';
import { useAccountData } from './account/useAccountData';
import { useProviderActions } from './account/useProviderActions';
import { UnlinkConfirm } from './account/UnlinkConfirm';
import { accountBackPathFromStorage } from './account/accountBackPath';
import '../styles/auth-account.css';
import { BackLabel } from '../components/NavGlyphs';
import { Avatar } from '../components/Avatar';

// Форма без картинок (docs/archive/APP_2026-11.md, b27): плоские группы, одна залитая кнопка — «Данные из Telegram» (если бот не подключён).
export function AccountPage() {
  const { accessToken, logout } = useAuth();
  const tr = useTr();
  const isOffline = useIsOffline();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const { userId, providers, totp, loading, error, setError, refresh } = useAccountData(accessToken);
  const actions = useProviderActions(accessToken, refresh, setError);
  const emailNotice = emailLinkNotice(searchParams.get('linked'), searchParams.get('error'), tr);
  const initials = accountInitials(providers);
  const { unlinkProvider } = actions;
  // Силуэт 2FA — до первой загрузки: refresh не размонтирует секцию с только что выданными кодами.
  const [loadedOnce, setLoadedOnce] = useState(false);
  if (!loading && !loadedOnce) setLoadedOnce(true);

  return (
    <div className="aa-root light-lock">
      <div className="ds-sheet-head ds-sheet-head--page">
        <button type="button" className="ds-back" onClick={() => navigate(accountBackPathFromStorage())}><BackLabel>Назад</BackLabel></button>
      </div>
      <div className="ds-page">
        <OfflineBanner offline={isOffline} />
        <div className="aa-head">
          {initials
            ? <Avatar initials={initials} className="aa-avatar" />
            : loading && <div className="skel aa-avatar aa-avatar--skel" aria-hidden />}
          <div className="aa-head-text">
            <div className="ds-eyebrow">Аккаунт</div>
            <h1 className="ds-h1">Вход и{'\u00a0'}защита</h1>
          </div>
          <span className="pp-block-sign aa-head-sign" aria-hidden="true"><Limits size="square" /></span>
        </div>

        {error && <PaperAlert title={error} sign="limits" className="aa-alert" />}
        {!loading && <SiteLoginHint providers={providers} />}
        <AccountLinkSection providers={providers} loading={loading} onLinked={refresh} />

        <div className="aa-cols">
          <div className="aa-col">
            <SignInMethods
              providers={providers} userId={userId} loading={loading} busy={actions.busy}
              onLink={{ vk: actions.linkVk, yandex: actions.linkYandex }} onUnlink={actions.setUnlinkProvider}
            />
            <EmailLettersGroup
              providers={providers} userId={userId} loading={loading} busy={actions.busy} accessToken={accessToken}
              onUnlink={() => actions.setUnlinkProvider('email')} notice={emailNotice} onLinked={() => { void refresh(); }}
            />
          </div>
          <div className="aa-col">
            {!loadedOnce ? <GroupSkeleton /> : <TwoFactorSection accessToken={accessToken} totp={totp} onChanged={refresh} />}
            <TherapistRoleGroup />
            <section className="aa-group"><div className="ds-rows"><Link to="/subscribe" className="ds-list-row ds-list-row--nav ds-list-row--hover"><span className="ds-list-body"><span className="aa-row-title">Подписка</span><span className="aa-row-sub">Регулярная поддержка проекта</span></span><span className="ds-chev" aria-hidden="true" /></Link></div></section>
          </div>
        </div>
        <AccountFooter logout={logout} />
      </div>
      {unlinkProvider && <UnlinkConfirm provider={unlinkProvider} onConfirm={actions.performUnlink} onCancel={() => actions.setUnlinkProvider(null)} />}
    </div>
  );
}
