import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import type { TherapyClientSummary } from '../../api';
import { ClientMemoCard } from './ClientMemoCard';
import { useMemoOpen } from './clientMemoOpen';
import { ClientOverviewFormula } from './ClientOverviewFormula';
import { ClientWorkSummary } from './ClientWorkSummary';
import type { ClientDetail } from './clientSheetTypes';
import { OverviewBetween } from './OverviewBetween';
import { OverviewInviteLine } from './OverviewInviteLine';
import { OverviewLastSession } from './OverviewLastSession';
import { OverviewPlan } from './OverviewPlan';
import { OverviewTasks } from './OverviewTasks';
import { isOverviewEmpty, latestNote, planBlock } from './overviewWorkModel';
import { usePlanItems } from './plan/usePlanItems';
import '../../styles/therapist-card.css';
import '../../styles/client-overview.css';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
}

// «Обзор» карточки клиента: слева формула случая (цель, «О клиенте», схемы и режимы), справа работа (прошлая сессия,
// задания, план, между сессиями, сделанное). Блок без данных не рисуется. Раскладка — client-overview.css.
export function ClientOverviewTab({ selectedClient, detail }: Props) {
  const { localConcept, concept, activeSchemaIds, activeModeIds, notes, clientDiary, clientTasks, setClientTab } = detail;
  const goals = (localConcept.goals || concept?.goals) as string | undefined;
  const [memoOpen] = useMemoOpen(selectedClient, detail);
  const planItems = usePlanItems(selectedClient.telegramId);
  const plan = planBlock(planItems.items, planItems.failed);
  const offline = isVirtualClient(selectedClient);
  const isEmpty = isOverviewEmpty({ goals: !!goals, schemas: activeSchemaIds.length, modes: activeModeIds.length, notes: notes.length, diary: clientDiary.length, tasks: clientTasks.length, plan });

  return (
    <div className="tk-ov">
      <div className="ov2-top tk-col">
        {goals && (
          <section className="pp-block pp-block--note tk-goal">
            <h2 className="ds-label tk-sec-label">Цель терапии</h2>
            <p className="tk-text">{goals}</p>
          </section>
        )}

        <ClientMemoCard key={String(selectedClient.telegramId)} client={selectedClient} detail={detail} open={memoOpen} />
        {isEmpty && <button type="button" className="ds-link ov2-act" onClick={() => setClientTab('concept')}>Заполнить концептуализацию →</button>}
      </div>

      <div className="ov2-work tk-col">
        <OverviewLastSession notes={notes} />
        {!isEmpty && <OverviewTasks tasks={clientTasks} />}
        {!isEmpty && <OverviewPlan block={plan} onOpenPlan={() => setClientTab('plan')} />}
        {!offline && <OverviewBetween detail={detail} sinceDay={latestNote(notes)?.date ?? null} />}
        {!isEmpty && <ClientWorkSummary detail={detail} />}
        {offline && <OverviewInviteLine selectedClient={selectedClient} />}
      </div>

      <div className="ov2-formula tk-col"><ClientOverviewFormula detail={detail} /></div>
    </div>
  );
}
