import { useState } from 'react';
import type { ClientDetail } from './clientSheetTypes';
import { ConceptSchemaSheet } from './ConceptSchemaSheet';
import { ConceptTabHead } from './concept/ConceptTabHead';
import { ConceptUnreadableNote } from './concept/ConceptUnreadableNote';
import { ConceptExtraPanel } from './concept/ConceptExtraPanel';
import type { ConceptExtra } from './concept/conceptExtras';
import { ConceptPaperProvider } from './concept/ConceptPaperProvider';
import { SceneConceptStart } from '../art/AppScenesMore';
import { ClientEmptyState } from './ClientEmptyState';
import { useTr } from '../../utils/addressForm';
import '../../styles/guide-reference.css';
import '../../styles/therapist-guide.css';
import '../../styles/therapist-concept.css';
import { ConceptLoadFailed } from './concept/ConceptLoadFailed';
import type { AssignPreset } from './assignTemplates';
import { DetailGuideScope } from './guide/GuideClientScope';
import { useConceptGuide } from './guide/useConceptGuide';
import { guideMarkClient } from './guide/marks/useClientGuideMarks';
import { isConceptEmpty, type RecordRef } from './concept/conceptTabModel';
import { useConceptRecords } from './concept/useConceptRecords';
import { ConceptBlank } from './concept/ConceptBlank';
import { ConceptRecordSheet } from './concept/ConceptRecordSheet';
import { BLANK_FIELDS, useLegacyKeys, type ConceptValues } from './concept/conceptSections';
import { FullConceptEntry, type ConceptScreen } from './fullConcept/FullConceptEntry';

interface Props {
  detail: ClientDetail; onOpenCanvas?: (mapId: number) => void; onAssign?: (preset: AssignPreset) => void;
  /** «журнал →» у «делали …» в подсказках: журнал техник во вкладке «Задания». */
  onOpenJournal?: () => void;
}
// Вкладка «Концептуализация»: шапка, строка статуса и «Бланк случая» одним экраном; запись открывается листом справа.
// Схема случая, сверка и история — из меню «⋯». Загрузка упала — вместо вкладки плашка с «Повторить».
export function ClientConceptTab(props: Props) {
  const { conceptLoad, reloadConcept } = props.detail;
  return conceptLoad.failed ? <ConceptLoadFailed load={conceptLoad} onRetry={reloadConcept} /> : <ConceptTabBody {...props} />;
}

function ConceptTabBody({ detail, onOpenCanvas, onAssign, onOpenJournal }: Props) {
  const [schemaOpen, setSchemaOpen] = useState(false);
  const [extra, setExtra] = useState<ConceptExtra | null>(null);
  const [screen, setScreen] = useState<ConceptScreen | null>(null);
  const [started, setStarted] = useState(false);
  const [record, setRecord] = useState<RecordRef | null>(null);
  const records = useConceptRecords(detail);
  const values = detail.localConcept as ConceptValues;
  const notes = useLegacyKeys(values).filter((k) => !BLANK_FIELDS.includes(k));
  const guide = useConceptGuide({
    onAssign, tasks: detail.clientTasks, onOpenJournal, plan: { clientId: detail.selectedClient?.urlCode }, client: guideMarkClient(detail.selectedClient),
  });
  const empty = isConceptEmpty({ schemaIds: detail.activeSchemaIds, modeIds: detail.activeModeIds, currentProblems: values.currentProblems, goals: values.goals, earlyExperience: values.earlyExperience, triggers: values.triggers, modeTransitions: values.modeTransitions })
    && notes.length === 0;
  return (
    <ConceptPaperProvider Empty={SchemaEmpty}>
    <DetailGuideScope detail={detail}>
    <div className="page-inner-wide tcp-page tk-col">
      <div className="tcp-col">
        <ConceptUnreadableNote fields={detail.concept?.unreadable} />
        <ConceptTabHead detail={detail} empty={empty} bare={empty && !started} onExtra={setExtra} onForm={() => setScreen('form')} onSchema={() => setSchemaOpen(true)} />
        <div className="gr-wrap tcp-panel">
          {empty && !started
            ? <ConceptEmpty onAdd={() => setStarted(true)} />
            : <ConceptBlank detail={detail} records={records} onOpen={setRecord} notes={notes} picker={started ? 'schema' : null} />}
        </div>
        {extra && <ConceptExtraPanel detail={detail} which={extra} onClose={() => setExtra(null)} />}
        <FullConceptEntry detail={detail} open={screen} onOpen={setScreen} />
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

const StartScene = () => <SceneConceptStart />;
const SchemaEmpty = (p: { title: string; text: string; action: string; onAction: () => void }) => <ClientEmptyState art={StartScene} {...p} />;

// Пустая концептуализация: одно действие — первая схема.
function ConceptEmpty({ onAdd }: { onAdd: () => void }) {
  const tr = useTr();
  return <ClientEmptyState art={StartScene} title={tr('Начни с одной схемы', 'Начните с одной схемы')} text="По рассказу на сессии" action="Добавить схему" onAction={onAdd} />;
}
