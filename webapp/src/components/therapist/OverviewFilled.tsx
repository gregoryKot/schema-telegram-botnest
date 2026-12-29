import { isVirtualClient } from '../../../../shared/src/therapy/clientSheetHelpers';
import type { TherapyClientSummary } from '../../api';
import { todayStr } from '../../utils/format';
import { Ribbon } from '../art/PaperArt';
import { ClientEmptyState } from './ClientEmptyState';
import type { ClientDetail } from './clientSheetTypes';
import { OverviewInvite } from './OverviewInvite';
import { OverviewModes } from './OverviewModes';
import { OverviewNext } from './OverviewNext';
import { lastPhrase, recallModes, sessionPlanTitle, sinceLast } from './overviewRecallModel';
import { OverviewTaskTile } from './OverviewTaskTile';
import { OverviewTrail } from './OverviewTrail';
import { latestNote, type PlanBlock } from './overviewWorkModel';
import { splitTasks } from './tasksTabModel';

/** Показать нечего, а клиент не новый: заголовок, строка и кнопка общего пустого блока — по состоянию плана. */
const BLANK = {
  empty: ['Плана пока нет', 'Пункт плана встанет здесь первым', 'Составить план'],
  idle: ['Открытых дел в плане нет', 'Пункт плана встанет здесь первым', 'Открыть план'],
  failed: ['План не загрузился', 'Свежая попытка — на вкладке плана', 'Открыть план'],
} as const;

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
  plan: PlanBlock;
  sharing: boolean;
  /** Выше уже есть запрос или «О клиенте»; нет — на их месте «Записать запрос», плитки не едут вверх. */
  who: boolean;
}

/** Всё ниже запроса у не-нового клиента: пункт плана, плитки и действия, которых нет наверху. */
export function OverviewFilled({ selectedClient, detail, plan, sharing, who }: Props) {
  const { localConcept, concept, notes, clientDiary, clientHistory, clientTasks, setClientTab } = detail;
  const today = todayStr();
  const item = plan.kind === 'active' ? plan.item : plan.kind === 'idle' ? plan.next : null;
  const next = sharing || !item ? null
    : { title: plan.kind === 'active' ? sessionPlanTitle(selectedClient, today) : 'Дальше по плану', text: item.text };
  const note = latestNote(notes);
  const past = sharing ? '' : lastPhrase(note?.text ?? '');
  const since = note && !isVirtualClient(selectedClient) ? sinceLast(clientHistory, clientDiary, note.date) : null;
  const open = splitTasks(clientTasks, today).open;
  const modes = sharing ? [] : recallModes(concept, localConcept);
  const tiles = !!past || !!since || open.length > 0 || modes.length > 0;
  const blank = !next && !tiles && !who;
  const noPlan = !sharing && plan.kind === 'empty';
  const empty = plan.kind === 'active' ? null : BLANK[plan.kind];

  return (
    <>
      {(next || tiles) && !who && !sharing && <div className="ov-who"><button type="button" className="ds-link ov-link" onClick={() => setClientTab('concept')}>Записать запрос</button></div>}
      {(next || tiles) && (
        <ul className="ov-seq">
          {next && <OverviewNext {...next} onTab={setClientTab} />}
          <OverviewTrail past={past} since={since} onTab={setClientTab} />
          <OverviewTaskTile open={open} today={today} sharing={sharing} onTab={setClientTab} />
          <OverviewModes modes={modes} onMode={() => setClientTab('concept')} />
        </ul>
      )}
      {blank && !sharing && empty && (
        <ClientEmptyState art={Ribbon} title={empty[0]} text={empty[1]} action={empty[2]} onAction={() => setClientTab('plan')} />
      )}
      <div className="ov-actions">
        {noPlan && !blank && <button type="button" className="ds-btn ds-btn--secondary" onClick={() => setClientTab('plan')}>Составить план</button>}
        {isVirtualClient(selectedClient) && <OverviewInvite selectedClient={selectedClient} />}
      </div>
    </>
  );
}
