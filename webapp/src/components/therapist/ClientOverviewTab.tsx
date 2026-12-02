import { workTitle } from '../../../../shared/src/therapy/sessionWork/names';
import { normalizeSessionWork } from '../../../../shared/src/therapy/sessionWork/normalize';
import type { TherapyClientSummary } from '../../api';
import { fmtDate } from '../../utils/format';
import { ClientOverviewSidebar } from './ClientOverviewSidebar';
import { SignHead } from './SignArt';
import { ClientMemoCard } from './ClientMemoCard';
import { useMemoOpen } from './clientMemoOpen';
import { ClientOverviewActions } from './ClientOverviewActions';
import { OverviewSchemas } from './ClientOverviewSchemas';
import { PaperGroups } from './ClientOverviewGroups';
import { OverviewEntries } from './ClientOverviewParts';
import { ClientWorkSummary } from './ClientWorkSummary';
import { diaryPreview, summarizeModes } from './clientOverviewModel';
import { modeGroupLook } from '../../../../shared/src/theme/entityLook';
import type { ClientDetail } from './clientSheetTypes';
import '../../styles/therapist-card.css';

interface Props {
  selectedClient: TherapyClientSummary;
  detail: ClientDetail;
}

// «Обзор» карточки клиента (#906, #1840 П3): слева блоки через одну линию — цель терапии (serif), «О клиенте»,
// схемы строкой на домен (SelectedSchemas — как в «Концептуализации»), группы режимов на бумаге, заметка сессии,
// записи; внизу — один тихий ряд редких действий (ClientOverviewActions). «+ Задание / + Заметка» — в шапке.
export function ClientOverviewTab({ selectedClient, detail }: Props) {
  const { localConcept, concept, activeSchemaIds, activeModeIds, notes, clientDiary, setClientTab } = detail;
  const goals = (localConcept.goals || concept?.goals) as string | undefined;
  const groups = summarizeModes(activeModeIds).filter(g => g.modes.length > 0).map(g => ({ id: g.id, name: g.name, look: modeGroupLook(g.id), items: g.modes }));
  const [memoOpen, openMemo] = useMemoOpen(selectedClient);
  const isEmpty = !goals && activeSchemaIds.length === 0 && activeModeIds.length === 0 && notes.length === 0 && clientDiary.length === 0;

  return (
    <div className="tk-ov">
      <div className="tk-col">
        {goals && (
          <section className="pp-block pp-block--note tk-goal">
            <h2 className="ds-label tk-sec-label">Цель терапии</h2>
            <p className="tk-text">{goals}</p>
            <button className="ds-link" onClick={() => setClientTab('concept')}>Открыть концептуализацию →</button>
          </section>
        )}

        <ClientMemoCard key={String(selectedClient.telegramId)} client={selectedClient} detail={detail} open={memoOpen} />

        <OverviewSchemas ids={activeSchemaIds} />
        {groups.length > 0 && (
          <PaperGroups label="Карта режимов" groups={groups}
            action={<button className="ds-link" onClick={() => setClientTab('concept')}>Редактировать →</button>} />
        )}

        {notes.length > 0 && (
          <section className="pp-block tk-leaf">
            <div className="ds-head-row tk-card-head">
              <SignHead kind="pebbles" className="ds-label">Заметка сессии</SignHead>
              <button className="ds-link" onClick={() => setClientTab('sessions')}>Все заметки →</button>
            </div>
            {/* Запись без текста (#1330) — названия пунктов «Что делали». */}
            <div className="tk-note-text">{notes[0].text || normalizeSessionWork(notes[0].work).map(workTitle).join(' · ')}</div>
            <div className="ds-sub tk-note-date">{fmtDate(notes[0].date)}</div>
          </section>
        )}

        {!isEmpty && <ClientWorkSummary detail={detail} />}

        {clientDiary.length > 0 && <OverviewEntries entries={diaryPreview(clientDiary)} onAll={() => setClientTab('client_notes')} />}
        <ClientOverviewActions selectedClient={selectedClient} detail={detail} onFillConcept={isEmpty ? () => setClientTab('concept') : undefined} onAddMemo={memoOpen ? undefined : openMemo} />
      </div>

      <ClientOverviewSidebar selectedClient={selectedClient} detail={detail} />
    </div>
  );
}
