import type { TherapyClientSummary } from '../../api';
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

// Сайдбар «Обзора» (#906, #1840 П3): переходы, приглашение офлайн-клиента и трекер — лист соломы (ClientTrackerSheet).
// «Встречи» живут в шапке карточки (ClientHeaderMeeting), редкие действия — в её «⋯».
export function ClientOverviewSidebar({ selectedClient, detail }: Props) {
  const { clientHistory, setClientTab } = detail;
  return (
    <aside className="tk-side">
      <ClientOverviewLinks clientId={selectedClient.telegramId} setClientTab={setClientTab} />
      {isVirtualClient(selectedClient) && <OfflineInviteCard selectedClient={selectedClient} />}
      <ClientTrackerSheet todayIndex={selectedClient.todayIndex} history={clientHistory} needs={needBars(clientHistory[0]?.ratings)} />
    </aside>
  );
}
