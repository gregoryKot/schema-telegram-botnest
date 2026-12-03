import { workTitle } from '../../../../shared/src/therapy/sessionWork/names';
import { normalizeSessionWork } from '../../../../shared/src/therapy/sessionWork/normalize';
import type { TherapyClientSummary } from '../../api';
import { fmtDate } from '../../utils/format';
import { ClientOverviewSidebar } from './ClientOverviewSidebar';
import { SignHead } from './SignArt';
import { ClientMemoCard } from './ClientMemoCard';
import { useMemoOpen } from './clientMemoOpen';
import { ClientOverviewFormula } from './ClientOverviewFormula';
import { OverviewEntries } from './ClientOverviewParts';
import { ClientWorkSummary } from './ClientWorkSummary';
import { diaryPreview } from './clientOverviewModel';
import type { ClientDetail } from './clientSheetTypes';
import '../../styles/therapist-card.css';
import '../../styles/client-overview.css';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
}

// «Обзор» карточки клиента: три группы блоков через одну линию — верх (цель, «О клиенте»), работа (заметка сессии,
// сводка, записи, сайдбар), формула (схемы, режимы). Раскладка групп — client-overview.css.
export function ClientOverviewTab({ selectedClient, detail }: Props) {
  const { localConcept, concept, activeSchemaIds, activeModeIds, notes, clientDiary, setClientTab } = detail;
  const goals = (localConcept.goals || concept?.goals) as string | undefined;
  const [memoOpen] = useMemoOpen(selectedClient, detail);
  const isEmpty = !goals && activeSchemaIds.length === 0 && activeModeIds.length === 0 && notes.length === 0 && clientDiary.length === 0;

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
      </div>

      <div className="ov2-work tk-col">
        {notes.length > 0 && (
          <section className="pp-block tk-leaf">
            <div className="ds-head-row tk-card-head">
              <SignHead kind="pebbles" className="tk-sec-title">Заметка сессии</SignHead>
            </div>
            {/* Запись без текста (#1330) — названия пунктов «Что делали». */}
            <div className="tk-note-text">{notes[0].text || normalizeSessionWork(notes[0].work).map(workTitle).join(' · ')}</div>
            <div className="ds-sub tk-note-date">{fmtDate(notes[0].date)}</div>
          </section>
        )}

        {!isEmpty && <ClientWorkSummary detail={detail} />}

        {clientDiary.length > 0 && <OverviewEntries entries={diaryPreview(clientDiary)} onAll={() => setClientTab('client_notes')} />}
        {isEmpty && <button type="button" className="ds-link" onClick={() => setClientTab('concept')}>Заполнить концептуализацию →</button>}
        <ClientOverviewSidebar selectedClient={selectedClient} detail={detail} />
      </div>

      <div className="ov2-formula tk-col"><ClientOverviewFormula detail={detail} /></div>
    </div>
  );
}
