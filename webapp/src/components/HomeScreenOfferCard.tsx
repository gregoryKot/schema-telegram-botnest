import { getHost } from '../../../shared/src/host';
import { buildHomeScreenHint } from '../../../shared/src/host/homeScreen';
import { snoozeSiteLogin } from '../../../shared/src/account/siteLoginOffer';
import { useHomeScreenOffer } from '../hooks/useHomeScreenOffer';
import { useSiteLoginStep } from '../hooks/useSiteLoginStep';
import { useInstallHandoff } from '../hooks/useInstallHandoff';
import { useTr } from '../utils/addressForm';
import { InstallAppButton } from './InstallAppButton';
import { SiteAccessCard } from './SiteAccessCard';
import { EntitySheet } from './paper/EntitySheet';
import { EntryBrand } from './paper/EntryHead';
import '../styles/sheet-tasks.css';

// «Установить приложение» на «Ещё» — только внутри мессенджера: кнопка открывает /install во внешнем браузере
// с кодом передачи сессии (одноразовая ссылка входа — её просит только ВИДИМАЯ карточка). Отложил — вернётся
// через неделю, отказался — не вернётся. Вид — лист неба, как полоса «Приложение» лендинга; в углу — сам значок.
// Одно предложение за раз: пока видна эта карточка, приглашения «добавь вход» (SiteAccessCard) нет — его
// несёт сама установка (InstallAppButton), и отказ от неё откладывает и приглашение.
export function HomeScreenOfferCard() {
  const offer = useHomeScreenOffer('today');
  return offer.visible ? <OfferBody offer={offer} /> : <SiteAccessCard />;
}

function OfferBody({ offer }: { offer: ReturnType<typeof useHomeScreenOffer> }) {
  const tr = useTr();
  const { href } = useInstallHandoff();
  const { need } = useSiteLoginStep();
  const dismiss = (close: () => void) => () => { snoozeSiteLogin(); close(); };
  const hint = need === 'needed'
    ? tr('Сначала добавь VK ID или Яндекс ID: без них в приложение не войти.', 'Сначала добавьте VK ID или Яндекс ID: без них в приложение не войти.')
    : buildHomeScreenHint(offer.platform);
  const text = `Приложение на экране телефона — открывается без ${getHost().id === 'max' ? 'MAX' : 'Telegram'}, в одно касание. ${hint}`;
  return (
    <EntitySheet surface="tile" look={{}} art={<EntryBrand />} title={tr('Держи под рукой', 'Держите под рукой')} sub={text} className="hso-card ef-bare ef-art">
      <div className="hso-actions">
        <InstallAppButton need={need} href={href} className="ds-btn" onActivated={offer.noteAddTriggered} />
        <span className="hso-quiet"><button type="button" className="ds-link" onClick={dismiss(offer.later)}>Позже</button>
          <button type="button" className="ds-link" onClick={dismiss(offer.never)}>Не предлагать</button></span>
      </div>
    </EntitySheet>
  );
}
