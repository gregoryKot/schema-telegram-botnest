import type { TherapyClientSummary } from '../../api';
import { NextSessionCard, StartDateCard } from './ClientSessionInfoCards';
import { OfflineInviteCard } from './OfflineInviteCard';
import { MeetingDaysCard } from './MeetingDaysCard';
import { ClientOverviewLinks } from './ClientOverviewLinks';
import { ClientTrackerSheet } from './ClientTrackerSheet';
import { needBars } from './clientOverviewModel';
import type { ClientDetail } from './clientSheetTypes';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
}

// Сайдбар «Обзора» (#906, #1840 П3). «Встречи» — один блок с заголовком, три строки ключ-значение (#2047); трекер — лист соломы
// (ClientTrackerSheet) со строками на бумаге; действия внизу — тихие, без карточки.
export function ClientOverviewSidebar({ selectedClient, detail }: Props) {
  const { clientHistory, setClientTab, exportCopied, exportEmpty, handleExport } = detail;
  // «+ Задание/Заметка» — в шапке или на «Обзоре»; здесь остальные. Пустой концепт — без экспорта; офлайн-клиенту YSQ не запросить.
  const btn = 'ds-btn ds-btn--secondary ds-btn--sm';
  return (
    <aside className="tk-side">
      <section className="pp-block pp-block--note tk-meet">
        <h2 className="ds-label">Встречи</h2>
        <NextSessionCard selectedClient={selectedClient} detail={detail} />
        <MeetingDaysCard key={String(selectedClient.telegramId)} selectedClient={selectedClient} detail={detail} />
        <StartDateCard selectedClient={selectedClient} detail={detail} />
      </section>
      <ClientOverviewLinks clientId={selectedClient.telegramId} setClientTab={setClientTab} />
      {isVirtualClient(selectedClient) && <OfflineInviteCard selectedClient={selectedClient} />}
      <ClientTrackerSheet todayIndex={selectedClient.todayIndex} history={clientHistory} needs={needBars(clientHistory[0]?.ratings)} />

      {(!isVirtualClient(selectedClient) || !exportEmpty) && (
        <div className="tk-quick">
          {!isVirtualClient(selectedClient) && <button className={btn} onClick={() => setClientTab('ysq')}>Запросить тест на схемы</button>}
          {!exportEmpty && <button className={btn} onClick={handleExport}>Экспорт концепта{exportCopied ? ' ✓' : ''}</button>}
        </div>
      )}
    </aside>
  );
}
