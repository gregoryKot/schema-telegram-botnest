import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import type { TherapyClientSummary } from '../../api';
import { todayStr } from '../../utils/format';
import { useScreenShare } from '../appShell/screenShareMode';
import { Skeleton } from '../Skeleton';
import { ClientMemoCard } from './ClientMemoCard';
import { useMemoOpen } from './clientMemoOpen';
import type { ClientDetail } from './clientSheetTypes';
import { OverviewFirstSession } from './OverviewFirstSession';
import { OverviewMore } from './OverviewMore';
import { firstPhrase, lastPhrase, recallModes, sessionPlanTitle, sinceLast } from './overviewRecallModel';
import { OverviewTrail } from './OverviewTrail';
import { OverviewWho } from './OverviewWho';
import { latestNote, overviewState, planBlock } from './overviewWorkModel';
import { usePlanItems } from './plan/usePlanItems';
import '../../styles/therapist-tabs.css';
import '../../styles/therapist-sessions-tasks.css';
import '../../styles/therapist-card.css';
import '../../styles/therapist-guide.css';
import '../../styles/client-overview.css';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
}

// «Обзор» карточки клиента — вспомнить человека за минуту до встречи: запрос, «О клиенте» и режимы, дорожка
// «в прошлый раз — с тех пор — сегодня», кнопки разделов. Без данных блока нет. Раскладка — client-overview.css.
export function ClientOverviewTab({ selectedClient, detail }: Props) {
  const { localConcept, concept, activeSchemaIds, activeModeIds, activeConcernIds, notes, clientDiary, clientHistory, clientTasks, setClientTab } = detail;
  const sharing = useScreenShare(); // экран видит сам клиент: записей терапевта в дереве нет
  const [memoOpen] = useMemoOpen(selectedClient, detail);
  const planItems = usePlanItems(selectedClient.urlCode);
  const plan = planBlock(planItems.items, planItems.failed);
  const request = firstPhrase(localConcept.currentProblems ?? concept?.currentProblems ?? '');
  const note = latestNote(notes);
  const state = overviewState({
    request: !!request || activeConcernIds.length > 0, goals: !!(localConcept.goals || concept?.goals), memo: !!selectedClient.memo,
    schemas: activeSchemaIds.length, modes: activeModeIds.length, notes: notes.length, diary: clientDiary.length, tasks: clientTasks.length, plan,
  });
  const next = !sharing && (plan.kind === 'active' || plan.kind === 'empty' || plan.kind === 'idle')
    ? { title: sessionPlanTitle(selectedClient, todayStr()), text: plan.kind === 'active' ? plan.item.text : null, action: plan.kind === 'idle' ? 'Открыть план' : 'Составить план' }
    : null;

  return (
    <div className="ds-page tk-ov tk-col">
      <OverviewWho request={sharing ? '' : request} concernIds={sharing ? [] : activeConcernIds} memoShown={memoOpen && !sharing}
        modes={sharing ? [] : recallModes(concept, localConcept)} onMode={() => setClientTab('concept')}>
        <ClientMemoCard key={String(selectedClient.urlCode)} client={selectedClient} detail={detail} open={memoOpen} />
      </OverviewWho>
      {state === 'wait' && <Skeleton width="min(640px, 100%)" height={152} radius={16} />}
      {state === 'new' && <OverviewFirstSession selectedClient={selectedClient} onRequest={() => setClientTab('concept')} />}
      {state === 'filled' && (
        <>
          <OverviewTrail past={sharing ? '' : lastPhrase(note?.text ?? '')} next={next} onTab={setClientTab}
            since={note && !isVirtualClient(selectedClient) ? sinceLast(clientHistory, clientDiary, note.date) : null} />
          <OverviewMore selectedClient={selectedClient} tasks={clientTasks} sharing={sharing} onTab={setClientTab} />
        </>
      )}
    </div>
  );
}
