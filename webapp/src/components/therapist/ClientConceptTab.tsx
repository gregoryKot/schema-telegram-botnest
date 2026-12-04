import { useState } from 'react';
import type { ClientDetail } from './clientSheetTypes';
import { ConceptSchemaSheet } from './ConceptSchemaSheet';
import { ConceptTabHead } from './concept/ConceptTabHead';
import { ConceptUnreadableNote } from './concept/ConceptUnreadableNote';
import { ConceptExtraPanel } from './concept/ConceptExtraPanel';
import type { ConceptExtra } from './concept/conceptExtras';
import { ConceptPaperProvider } from './concept/ConceptPaperProvider';
import { SceneConceptStart } from '../art/AppScenesMore';
import { LineTabs } from '../LineTabs';
import '../../styles/guide-reference.css';
import '../../styles/therapist-guide.css';
import '../../styles/therapist-concept.css';
import { ConceptLoadFailed } from './concept/ConceptLoadFailed';
import type { AssignPreset } from './assignTemplates';
import { DetailGuideScope } from './guide/GuideClientScope';
import { useConceptGuide } from './guide/useConceptGuide';
import { guideMarkClient } from './guide/marks/useClientGuideMarks';
import { conceptTabList, isConceptEmpty, type ConceptTabId, type RecordRef } from './concept/conceptTabModel';
import { useConceptRecords } from './concept/useConceptRecords';
import { ConceptBriefTab } from './concept/ConceptBriefTab';
import { ConceptRecordTab } from './concept/ConceptRecordTab';
import { ConceptRecordSheet } from './concept/ConceptRecordSheet';
import { ConceptGoalsTab } from './concept/ConceptGoalsTab';
import { ConceptLegacyNotes } from './concept/ConceptLegacyNotes';
import { useLegacyKeys, type ConceptValues } from './concept/conceptSections';

interface Props {
  detail: ClientDetail; onOpenCanvas?: (mapId: number) => void; onAssign?: (preset: AssignPreset) => void;
  /** «журнал →» у «делали …» в подсказках: журнал техник во вкладке «Задания». */
  onOpenJournal?: () => void;
}
// Вкладка «Концептуализация» в облике справочника: шапка, строка статуса, вкладки «Коротко · Схемы · Режимы · Запрос и цели»
// (и «Заметки», пока в прежних разделах есть текст); запись открывается листом справа. Схема случая — листом по кнопке «Схема»,
// сверка и история — из меню «⋯». Загрузка упала — вместо вкладки плашка с «Повторить».
export function ClientConceptTab(props: Props) {
  const { conceptLoad, reloadConcept } = props.detail;
  return conceptLoad.failed ? <ConceptLoadFailed load={conceptLoad} onRetry={reloadConcept} /> : <ConceptTabBody {...props} />;
}

function ConceptTabBody({ detail, onOpenCanvas, onAssign, onOpenJournal }: Props) {
  const [schemaOpen, setSchemaOpen] = useState(false);
  const [extra, setExtra] = useState<ConceptExtra | null>(null);
  const [tab, setTab] = useState<ConceptTabId>('brief');
  const [adding, setAdding] = useState(false);
  const [record, setRecord] = useState<RecordRef | null>(null);
  const records = useConceptRecords(detail);
  const values = detail.localConcept as ConceptValues;
  const notes = useLegacyKeys(values);
  const guide = useConceptGuide({
    onAssign, tasks: detail.clientTasks, onOpenJournal, plan: { clientId: detail.selectedClient?.telegramId }, client: guideMarkClient(detail.selectedClient),
  });
  const empty = isConceptEmpty({ schemaIds: detail.activeSchemaIds, modeIds: detail.activeModeIds, currentProblems: values.currentProblems, goals: values.goals });
  const tabs = conceptTabList({ schemas: detail.activeSchemaIds.length, modes: detail.activeModeIds.length, notes: notes.length > 0 });
  const pick = (t: ConceptTabId) => { setTab(t); setAdding(false); };
  const recordTab = (kind: RecordRef['kind']) => (
    <ConceptRecordTab key={kind} kind={kind} groups={kind === 'schema' ? records.schemas : records.modes} detail={detail} onOpen={setRecord} adding={adding} />
  );
  return (
    <ConceptPaperProvider emptyScene={<SceneConceptStart />}>
    <DetailGuideScope detail={detail}>
    <div className="page-inner-wide tcp-page">
      <div className="tcp-col">
        <ConceptUnreadableNote fields={detail.concept?.unreadable} />
        <ConceptTabHead detail={detail} onExtra={setExtra} onSchema={() => setSchemaOpen(true)} />
        <LineTabs tabs={tabs} value={tab} onPick={pick} label="Разделы концептуализации" look="scroll" />
        <div className="gr-wrap tcp-panel">
          {tab === 'brief' && (empty
            ? <ConceptEmpty onAdd={() => { setTab('schemas'); setAdding(true); }} />
            : <ConceptBriefTab detail={detail} records={records} onOpen={setRecord} onTab={pick} notes={notes.length > 0} />)}
          {tab === 'schemas' && recordTab('schema')}
          {tab === 'modes' && recordTab('mode')}
          {tab === 'goals' && <ConceptGoalsTab detail={detail} />}
          {tab === 'notes' && <ConceptLegacyNotes detail={detail} keys={notes} />}
        </div>
        {extra && <ConceptExtraPanel detail={detail} which={extra} onClose={() => setExtra(null)} />}
      </div>
      {schemaOpen && (
        <ConceptSchemaSheet detail={detail} onOpenCanvas={onOpenCanvas} onAssign={onAssign} onOpenJournal={onOpenJournal} onClose={() => setSchemaOpen(false)} />
      )}
      {record && (
        <ConceptRecordSheet key={`${record.kind}:${record.id}`} record={record} detail={detail} records={records} onOpen={setRecord} onClose={() => setRecord(null)} guide={guide.actions} />
      )}
      {guide.sheets}
    </div>
    </DetailGuideScope>
    </ConceptPaperProvider>
  );
}

// Пустая концептуализация: откуда это и зачем — одной подсказкой, и одно действие — первая схема.
function ConceptEmpty({ onAdd }: { onAdd: () => void }) {
  return (
    <section className="tcp-empty" aria-label="Концептуализация пуста">
      <span className="tcp-empty-art" aria-hidden="true"><SceneConceptStart /></span>
      <p className="tcp-empty-text">
        Здесь схемы, режимы и цели клиента собираются в одну карту случая: видно, что включается, откуда это и над чем работать.
        Начать удобнее со схем — по YSQ или по рассказу клиента.
      </p>
      <button type="button" className="ds-btn ds-btn--primary tcp-empty-btn" onClick={onAdd}>Добавить первую схему</button>
    </section>
  );
}
