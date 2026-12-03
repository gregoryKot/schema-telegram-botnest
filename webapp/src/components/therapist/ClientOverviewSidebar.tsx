import type { TherapyClientSummary } from '../../api';
import { ClientMeetings } from './ClientMeetings';
import { OfflineInviteCard } from './OfflineInviteCard';
import { ClientOverviewLinks } from './ClientOverviewLinks';
import { ClientTrackerSheet } from './ClientTrackerSheet';
import { needBars } from './clientOverviewModel';
import type { ClientDetail } from './clientSheetTypes';
import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
}

// Сайдбар «Обзора» (#906, #1840 П3): «Встречи» (ClientMeetings), переходы, приглашение офлайн-клиента и трекер — лист
// соломы (ClientTrackerSheet). Редкие действия — в ряду внизу основной колонки (ClientOverviewActions).
export function ClientOverviewSidebar({ selectedClient, detail }: Props) {
  const { clientHistory, setClientTab } = detail;
  return (
    <aside className="tk-side">
      <ClientMeetings key={String(selectedClient.telegramId)} selectedClient={selectedClient} detail={detail} />
      <ClientOverviewLinks clientId={selectedClient.telegramId} setClientTab={setClientTab} />
      {isVirtualClient(selectedClient) && <OfflineInviteCard selectedClient={selectedClient} />}
      <ClientTrackerSheet todayIndex={selectedClient.todayIndex} history={clientHistory} needs={needBars(clientHistory[0]?.ratings)} />
    </aside>
  );
}
