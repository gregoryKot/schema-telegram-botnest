import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import type { TherapyClientSummary } from '../../api';
import { useScreenShare } from '../appShell/screenShareMode';
import { PaperEmpty } from '../art/PaperEmpty';
import { Talk } from '../art/PaperArtSigns';
import { BlankSection } from './blank/BlankSection';
import { ClientMemoCard } from './ClientMemoCard';
import { useMemoOpen } from './clientMemoOpen';
import { useOpenCardObject } from './clientObjectParam';
import type { ClientDetail } from './clientSheetTypes';
import { ClientWorkSummary } from './ClientWorkSummary';
import { OverviewBetween } from './OverviewBetween';
import { OverviewClampText } from './OverviewClampText';
import { OverviewLastSession } from './OverviewLastSession';
import { OverviewPath, OverviewPlan } from './OverviewPlan';
import { OverviewRecall } from './OverviewRecall';
import { overviewPath, overviewRecall, sessionPlanTitle } from './overviewRecallModel';
import { OverviewStatus } from './OverviewStatus';
import { OverviewTasks } from './OverviewTasks';
import { OverviewWho } from './OverviewWho';
import { isOverviewEmpty, latestNote, planBlock } from './overviewWorkModel';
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

const GOAL_LINES = 4;

// «Обзор» карточки клиента — вспомнить человека за минуту до встречи. Слева — человек и ход работы: кто это,
// прошлая сессия, что было между; справа — с чего начать, что включается, цель, путь, задания. Пустое не рисуется.
// «Показ экрана»: остаётся только то, что клиент видит у себя: его записи и задания.
export function ClientOverviewTab({ selectedClient, detail }: Props) {
  const { localConcept, concept, activeSchemaIds, activeModeIds, activeConcernIds, notes, clientDiary, clientTasks, setClientTab } = detail;
  const today = todayStr();
  const openObject = useOpenCardObject();
  const sharing = useScreenShare();
  const [memoOpen] = useMemoOpen(selectedClient, detail);
  const planItems = usePlanItems(selectedClient.urlCode);
  const plan = planBlock(planItems.items, planItems.failed);
  const path = overviewPath(usePath(selectedClient.urlCode).path, today);
  const goals = (localConcept.goals ?? concept?.goals ?? '').trim();
  const request = (localConcept.currentProblems ?? concept?.currentProblems ?? '').trim();
  const openPlan = () => setClientTab('plan');
  const recall = overviewRecall(concept, { ...localConcept, modeIds: activeModeIds, schemaIds: activeSchemaIds });
  const texts = [goals, request].filter(Boolean).length;
  // Раскрытая «О клиенте» держит раскладку: иначе первое сохранение перемонтировало бы поле.
  const isEmpty = !memoOpen && isOverviewEmpty({ texts, terms: activeSchemaIds.length + activeModeIds.length + activeConcernIds.length, notes: notes.length, diary: clientDiary.length, tasks: clientTasks.length, plan });
  const memo = memoOpen && <ClientMemoCard key={String(selectedClient.urlCode)} client={selectedClient} detail={detail} open />;

  return (
    <div className="ds-page tk-ov">
      <OverviewStatus selectedClient={selectedClient} detail={detail} />
      {sharing && <p className="ov-quiet"><span>Показ экрана: рабочие записи на этой вкладке скрыты</span></p>}
      {isEmpty ? (
        <div className="tb-col">
          <PaperEmpty art={Talk}>Сюда попадут запрос, прошлая сессия, задания и записи клиента.</PaperEmpty>
          <button type="button" className="ds-link" onClick={() => setClientTab('concept')}>Заполнить концептуализацию</button>
        </div>
      ) : (
        <div className="tcp-blank tcp-blank--lead">
          <div className="tcp-blank-col">
            {!sharing && <OverviewWho request={request} concernIds={activeConcernIds} memo={memo} />}
            {!sharing && <OverviewLastSession notes={notes} />}
            {!isVirtualClient(selectedClient) && <OverviewBetween detail={detail} lastDay={latestNote(notes)?.date ?? null} />}
          </div>
          <div className="tcp-blank-col">
            {!sharing && <OverviewPlan title={sessionPlanTitle(selectedClient, today)} block={plan} onOpenPlan={openPlan} />}
            {!sharing && <OverviewRecall recall={recall} onAll={() => setClientTab('concept')} />}
            {!sharing && goals && <BlankSection sign="horizon" title="Цель терапии"><OverviewClampText className="ov-plain ov-goal" text={goals} lines={GOAL_LINES} /></BlankSection>}
            {!sharing && <OverviewPath path={path} block={plan} onOpenPlan={openPlan} />}
            <OverviewTasks tasks={clientTasks} onAll={() => setClientTab('tasks')} onAssign={() => detail.setShowAssign(true)} onOpen={(id) => { openObject('tasks', id); setClientTab('tasks'); }} />
            {!sharing && <div className="tcp-folds"><ClientWorkSummary detail={detail} /></div>}
          </div>
        </div>
      )}
    </div>
  );
}
