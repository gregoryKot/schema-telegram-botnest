import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import type { TherapyClientSummary } from '../../api';
import { useScreenShare } from '../appShell/screenShareMode';
import { PaperEmpty } from '../art/PaperEmpty';
import { Talk } from '../art/PaperArtSigns';
import { ClientMemoCard } from './ClientMemoCard';
import { useMemoOpen } from './clientMemoOpen';
import type { ClientDetail } from './clientSheetTypes';
import { OverviewAside } from './OverviewAside';
import { OverviewBetween } from './OverviewBetween';
import { OverviewLastSession } from './OverviewLastSession';
import { OverviewStatus } from './OverviewStatus';
import { OverviewTasks } from './OverviewTasks'; import { useOpenCardObject } from './clientObjectParam';
import { isOverviewEmpty, overviewPathText, planBlock } from './overviewWorkModel';
import { usePath } from './plan/path/usePath';
import { usePlanItems } from './plan/usePlanItems';
import { todayStr } from '../../utils/format';
import '../../styles/therapist-tabs.css';
import '../../styles/therapist-sessions-tasks.css';
import '../../styles/therapist-card.css';
import '../../styles/therapist-guide.css';
import '../../styles/client-overview.css';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
}

// «Обзор» карточки клиента (стиль D) — брифинг перед встречей: строка статуса, слева работа (лист «Прошлая сессия»,
// задания, записи клиента), справа справка (цель, план работы, свёртки). Блок без данных не рисуется.
// «Показ экрана»: записей терапевта нет, остаются задания и записи клиента. Раскладка — client-overview.css.
export function ClientOverviewTab({ selectedClient, detail }: Props) {
  const { localConcept, concept, activeSchemaIds, activeModeIds, notes, clientDiary, clientTasks, setClientTab } = detail;
  const openObject = useOpenCardObject(); const sharing = useScreenShare();
  const goals = (localConcept.goals || concept?.goals) as string | undefined;
  const [memoOpen] = useMemoOpen(selectedClient, detail);
  const planItems = usePlanItems(selectedClient.urlCode);
  const plan = planBlock(planItems.items, planItems.failed);
  const path = overviewPathText(usePath(selectedClient.urlCode).path, todayStr());
  const isEmpty = isOverviewEmpty({ goals: !!goals, schemas: activeSchemaIds.length, modes: activeModeIds.length, notes: notes.length, diary: clientDiary.length, tasks: clientTasks.length, plan });
  const memo = <ClientMemoCard key={String(selectedClient.urlCode)} client={selectedClient} detail={detail} open={memoOpen} />;

  return (
    <div className="ds-page tk-ov">
      <OverviewStatus selectedClient={selectedClient} detail={detail} />
      {isEmpty ? (
        <div className="tb-col">
          <PaperEmpty art={Talk}>Сюда попадут прошлая сессия, задания и записи клиента.</PaperEmpty>
          <button type="button" className="ds-link" onClick={() => setClientTab('concept')}>Заполнить концептуализацию</button>
          {memoOpen && !sharing && <div className="tcp-folds">{memo}</div>}
        </div>
      ) : (
        <div className="tcp-blank tcp-blank--lead">
          <div className="tcp-blank-col">
            {!sharing && <OverviewLastSession notes={notes} />}
            <OverviewTasks tasks={clientTasks} onAll={() => setClientTab('tasks')} onAssign={() => detail.setShowAssign(true)} onOpen={(id) => { openObject('tasks', id); setClientTab('tasks'); }} />
            {!isVirtualClient(selectedClient) && <OverviewBetween detail={detail} />}
          </div>
          {!sharing && <OverviewAside detail={detail} goals={goals} plan={plan} path={path} memo={memo} />}
        </div>
      )}
    </div>
  );
}
