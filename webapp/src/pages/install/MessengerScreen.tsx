import { AddHomeScreenButton } from '../../../../shared/src/host/AddHomeScreenButton';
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
  const ways = [providers.includes('vk') && 'VK ID', providers.includes('yandex') && 'Яндекс ID'].filter(Boolean).join(' или ');
  return (
    <InstallFrame title="Установить на телефон" lead={<>{tr('Открой эту страницу в браузере', 'Откройте эту страницу в браузере')} — там ставится приложение.</>}>
      {need === 'loading'
        ? <button type="button" className="ds-btn ds-btn--lg ip-cta" disabled>Открыть в браузере</button>
        : <AddHomeScreenButton href={href} className="ds-btn ds-btn--lg ip-cta">Открыть в браузере</AddHomeScreenButton>}
      {ways && <p className="ip-note">{tr(`В приложении войди через ${ways}: этот вход уже добавлен, записи будут те же.`, `В приложении войдите через ${ways}: этот вход уже добавлен, записи будут те же.`)}</p>}
    </InstallFrame>
  );
}
