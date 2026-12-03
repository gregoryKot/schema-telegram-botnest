import { useMemo, useState } from 'react';
import type { ClientDetail } from './clientSheetTypes';
import { ClientConceptFields } from './ClientConceptFields';
import { ClientConceptGraph } from './ClientConceptGraph';
import { ConceptTabHead } from './concept/ConceptTabHead';
import { ConceptUnreadableNote } from './concept/ConceptUnreadableNote';
import { ConceptExtraPanel } from './concept/ConceptExtraPanel';
import type { ConceptExtra } from './concept/conceptExtras';
import { ConceptPaperProvider } from './concept/ConceptPaperProvider';
import { SceneConceptStart } from '../art/AppScenesMore';
import '../../styles/therapist-concept.css';
import { useConceptView } from '../../../../shared/src/therapy/conceptGraph/conceptView';
import { useConceptDigest } from '../../../../shared/src/therapy/conceptGraph/ConceptDigest';
import { condenseSchemasRow } from '../../../../shared/src/therapy/conceptGraph/condenseSchemas';
import { ConceptLoadFailed } from './concept/ConceptLoadFailed';
import type { AssignPreset } from './assignTemplates';
import { DetailGuideScope } from './guide/GuideClientScope';
import { ConceptFieldsGuide } from './concept/ConceptFieldsGuide';
import type { RecordFocus } from './concept/ConceptRecordRows';

interface Props {
  detail: ClientDetail; onOpenCanvas?: (mapId: number) => void; onAssign?: (preset: AssignPreset) => void;
  /** «журнал →» у «делали …» в подсказках: журнал техник во вкладке «Задания». */
  onOpenJournal?: () => void;
}
// Вкладка «Концептуализация»: шапка, сводка, вид «Схема» или «Поля», панель из меню «Ещё действия»; вид — контекстом (ConceptPaperProvider).
// Загрузка упала — вместо полей плашка с «Повторить»; тело монтируется, когда ответ пришёл, и вид выбирает по нему.
export function ClientConceptTab(props: Props) {
  const { conceptLoad, reloadConcept } = props.detail;
  return conceptLoad.failed ? <ConceptLoadFailed load={conceptLoad} onRetry={reloadConcept} /> : <ConceptTabBody {...props} />;
}

function ConceptTabBody({ detail, onOpenCanvas, onAssign, onOpenJournal }: Props) {
  const [view, setView] = useConceptView(detail.activeModeIds.length); // раз при открытии (см. хук)
  // Панель сверки или истории — из меню «Ещё действия»; тап по схеме или режиму в «Коротко» открывает их запись (focus).
  const [extra, setExtra] = useState<ConceptExtra | null>(null);
  const head = { detail, view, onView: setView, onExtra: setExtra };
  const digestRows = useConceptDigest(detail.concept, detail.localConcept);
  const briefRows = useMemo(() => condenseSchemasRow(digestRows), [digestRows]);
  const [focus, setFocus] = useState<RecordFocus | null>(null);
  const onOpenRecord = (kind: 'schema' | 'mode', id: string) => setFocus((f) => ({ kind, id, n: (f?.n ?? 0) + 1 }));
  return (
    <ConceptPaperProvider emptyScene={<SceneConceptStart />}>
    <DetailGuideScope detail={detail}>
    <div className={`page-inner-wide tcp-page${view === 'graph' ? ' tcp--graph' : ''}`}>
      <ConceptUnreadableNote fields={detail.concept?.unreadable} />
      {view === 'graph' ? (
        <ClientConceptGraph detail={detail} onOpenCanvas={onOpenCanvas} onAssign={onAssign} onOpenJournal={onOpenJournal} head={head} digestRows={digestRows} focus={focus} onOpenRecord={onOpenRecord} />
      ) : (
        <>
          <ConceptTabHead {...head} />
          <ConceptFieldsGuide detail={detail} digestRows={briefRows} onAssign={onAssign} onOpenJournal={onOpenJournal} onOpenRecord={onOpenRecord} />
          <ClientConceptFields detail={detail} focus={focus} />
        </>
      )}
      {extra && <ConceptExtraPanel detail={detail} which={extra} onClose={() => setExtra(null)} />}
    </div>
    </DetailGuideScope>
    </ConceptPaperProvider>
  );
}
