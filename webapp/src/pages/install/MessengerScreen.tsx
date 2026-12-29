import { AddHomeScreenButton } from '../../../../shared/src/host/AddHomeScreenButton';
import { Skeleton, SkeletonLines } from '../../components/Skeleton';
import { StepUpProvider } from '../../components/stepUp/StepUpProvider';
import { useInstallHandoff } from '../../hooks/useInstallHandoff';
import { useSiteLoginStep } from '../../hooks/useSiteLoginStep';
import { useTr } from '../../utils/addressForm';
import { InstallFrame } from './InstallFrame';
import { SiteLoginStep } from './SiteLoginStep';

/**
 * /install внутри мессенджера: приложение ставится только из браузера, поэтому кнопка выводит туда. В Telegram
 * тому, кому нечем войти в приложение, сначала — шаг «добавь вход». StepUpProvider — код 2FA при привязке.
 */
export function MessengerScreen() {
  return <StepUpProvider><Steps /></StepUpProvider>;
}

function Steps() {
  const tr = useTr();
  const { href } = useInstallHandoff();
  const { need, providers, ...account } = useSiteLoginStep();
  if (need === 'needed') return <SiteLoginStep {...account} href={href} />;
  if (need === 'loading') {
    // Что покажем, решит ответ сервера: силуэт, а не кнопка, которая сменится шагом «добавь вход».
    return (
      <InstallFrame title="Приложение на телефон" lead={<SkeletonLines widths={['100%', '70%']} />}>
        <div role="status" aria-busy="true" aria-label="Загружаю"><Skeleton height={52} radius="var(--r-pill)" /></div>
      </InstallFrame>
    );
  }
  const ways = [providers.includes('vk') && 'VK ID', providers.includes('yandex') && 'Яндекс ID'].filter(Boolean).join(' или ');
  return (
    <InstallFrame title="Установить на телефон" lead={<>{tr('Открой эту страницу в браузере', 'Откройте эту страницу в браузере')} — там ставится приложение.</>}>
      <AddHomeScreenButton href={href} className="ds-btn ds-btn--lg ip-cta">Открыть в браузере</AddHomeScreenButton>
      {ways && <p className="ip-note">{tr(`В приложении войди через ${ways}: этот вход уже добавлен, записи будут те же.`, `В приложении войдите через ${ways}: этот вход уже добавлен, записи будут те же.`)}</p>}
    </InstallFrame>
  );
}
