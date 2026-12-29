import { useEffect, useState } from 'react';
import { getHost } from '../../../../shared/src/host';
import { buildHomeScreenHint, homeScreenPlatform } from '../../../../shared/src/host/homeScreen';
import { InstallAppButton } from '../InstallAppButton';
import { useSiteLoginStep } from '../../hooks/useSiteLoginStep';
import { useTr } from '../../utils/addressForm';
import { useInstallHandoff } from '../../hooks/useInstallHandoff';
import { useInstallPrompt } from '../../hooks/useInstallPrompt';
import { subscribeAppInstalled } from '../../utils/pwaInstall';
import { visitorInstallGuide } from '../installGuide/installSteps';
import { glue } from '../../../../shared/src/utils/typo';
import type { HomeIconMode } from './homeIconMode';

// Блок «Значок на экране» листа «Оформление» — постоянный путь к тому, что на
// «Сегодня» предлагает карточка. В мессенджере — та же кнопка (открывает
// /install в браузере); в браузере — установка PWA на месте.
export function HomeScreenSection({ mode }: { mode: Exclude<HomeIconMode, null> }) {
  return (
    <div id="s-home" className="st-body-block">
      <div className="ds-list-title">Значок на экране</div>
      {mode === 'messenger' ? <MessengerBody /> : <BrowserBody />}
    </div>
  );
}

function MessengerBody() {
  const platform = homeScreenPlatform(getHost().platform);
  const { href } = useInstallHandoff();
  const { need } = useSiteLoginStep();
  return (
    <>
      <div className="st-actions">
        <InstallAppButton need={need} href={href} className="ds-btn ds-btn--sm" />
      </div>
      <p className="st-text st-text--faint">{buildHomeScreenHint(platform)}</p>
    </>
  );
}

function BrowserBody() {
  const tr = useTr();
  const { canPrompt, install } = useInstallPrompt();
  const [installed, setInstalled] = useState(false);
  useEffect(() => subscribeAppInstalled(() => setInstalled(true)), []);
  const guide = visitorInstallGuide();

  if (installed) return <p className="st-text">{tr('Готово: значок появился. Открывай приложение с него.', 'Готово: значок появился. Открывайте приложение с него.')}</p>;
  return (
    <>
      <p className="st-text">
        Сайт ставится как приложение прямо из браузера: значок на экране, запуск на весь экран, вход тот же.
      </p>
      {canPrompt ? (
        <div className="st-actions">
          <button type="button" className="ds-btn ds-btn--sm" onClick={install}>Установить приложение</button>
        </div>
      ) : (
        <div>
          <div className="st-text st-text--faint">{guide.title}. {guide.browser}</div>
          <ol className="st-steps">
            {guide.steps.map(s => <li key={s}>{glue(s)}</li>)}
          </ol>
        </div>
      )}
    </>
  );
}
