import type { TherapyClientSummary } from '../../api';
import { useScreenShare } from '../appShell/screenShareMode';
import { ClientMemoCard } from './ClientMemoCard';
import { useMemoOpen } from './clientMemoOpen';
import type { ClientDetail } from './clientSheetTypes';
import { OverviewFilled } from './OverviewFilled';
import { OverviewFirstSession } from './OverviewFirstSession';
import { firstPhrase } from './overviewRecallModel';
import { OverviewWho } from './OverviewWho';
import { overviewState, planBlock } from './overviewWorkModel';
import '../../styles/therapist-tabs.css';
import '../../styles/therapist-sessions-tasks.css';
import '../../styles/therapist-card.css';
import '../../styles/therapist-guide.css';
import '../../styles/overview-grid.css';
import '../../styles/client-overview.css';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
}

// «Обзор» карточки клиента — вспомнить человека за минуту до встречи: запрос и «О клиенте», ряд плиток,
// первая — пункт плана. Без данных блока нет; повторов вкладок нет. Раскладка — overview-grid.css.
export function ClientOverviewTab({ selectedClient, detail }: Props) {
  const { localConcept, concept, activeSchemaIds, activeModeIds, activeConcernIds, notes, clientDiary, clientTasks, setClientTab } = detail;
  const sharing = useScreenShare(); // экран видит сам клиент: записей терапевта в дереве нет
  const [memoOpen] = useMemoOpen(selectedClient, detail);
  const plan = planBlock(detail.clientPlan.items, detail.clientPlan.failed);
  const request = firstPhrase(localConcept.currentProblems ?? concept?.currentProblems ?? '');
  const state = overviewState({
    request: !!request || activeConcernIds.length > 0, goals: !!(localConcept.goals || concept?.goals), memo: !!selectedClient.memo,
    schemas: activeSchemaIds.length, modes: activeModeIds.length, notes: notes.length, diary: clientDiary.length, tasks: clientTasks.length, plan,
  });

  return (
    <div className="ds-page tk-ov tk-col">
      <OverviewWho request={sharing ? '' : request} concernIds={sharing ? [] : activeConcernIds} memoShown={memoOpen && !sharing}>
        <ClientMemoCard key={String(selectedClient.urlCode)} client={selectedClient} detail={detail} open={memoOpen} />
      </OverviewWho>
      {state === 'new' && <OverviewFirstSession selectedClient={selectedClient} onRequest={() => setClientTab('concept')} />}
      {state === 'filled' && (
        <OverviewFilled selectedClient={selectedClient} detail={detail} plan={plan} sharing={sharing}
          who={!sharing && (!!request || activeConcernIds.length > 0 || memoOpen)} />
      )}
    </div>
  );
}
