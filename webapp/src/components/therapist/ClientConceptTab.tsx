import { useMemo, useState } from 'react';
import type { ClientDetail } from './clientSheetTypes';
import { ClientConceptFields } from './ClientConceptFields';
import { ConceptSchemaSheet } from './ConceptSchemaSheet';
import { ConceptTabHead } from './concept/ConceptTabHead';
import { ConceptUnreadableNote } from './concept/ConceptUnreadableNote';
import { ConceptExtraPanel } from './concept/ConceptExtraPanel';
import type { ConceptExtra } from './concept/conceptExtras';
import { ConceptPaperProvider } from './concept/ConceptPaperProvider';
import { SceneConceptStart } from '../art/AppScenesMore';
import '../../styles/therapist-concept.css';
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
// Вкладка «Концептуализация»: шапка, сводка «Коротко», поля; схема случая — листом поверх по кнопке «Схема» (ConceptSchemaSheet),
// панель — из меню «Ещё действия». Загрузка упала — вместо полей плашка с «Повторить».
export function ClientConceptTab(props: Props) {
  const { conceptLoad, reloadConcept } = props.detail;
  return conceptLoad.failed ? <ConceptLoadFailed load={conceptLoad} onRetry={reloadConcept} /> : <ConceptTabBody {...props} />;
}

function ConceptTabBody({ detail, onOpenCanvas, onAssign, onOpenJournal }: Props) {
  const [schemaOpen, setSchemaOpen] = useState(false);
  // Панель сверки или истории — из меню «Ещё действия»; тап по схеме или режиму в «Коротко» раскрывает их строку (focus).
  const [extra, setExtra] = useState<ConceptExtra | null>(null);
  const digestRows = useConceptDigest(detail.concept, detail.localConcept);
  // Цель в «Коротко» здесь не повторяется: раздел «Цели схема-терапии» стоит ниже на этом же экране.
  const briefRows = useMemo(() => condenseSchemasRow(digestRows.filter((r) => r.key !== 'goal')), [digestRows]);
  const [focus, setFocus] = useState<RecordFocus | null>(null);
  const onOpenRecord = (kind: 'schema' | 'mode', id: string) => setFocus((f) => ({ kind, id, n: (f?.n ?? 0) + 1 }));
  return (
    <ConceptPaperProvider emptyScene={<SceneConceptStart />}>
    <DetailGuideScope detail={detail}>
    <div className="page-inner-wide tcp-page">
      <div className="tcp-col">
        <ConceptUnreadableNote fields={detail.concept?.unreadable} />
        <ConceptTabHead detail={detail} onExtra={setExtra} onSchema={() => setSchemaOpen(true)} />
        <ConceptFieldsGuide detail={detail} digestRows={briefRows} onAssign={onAssign} onOpenJournal={onOpenJournal} onOpenRecord={onOpenRecord} />
        <ClientConceptFields detail={detail} focus={focus} />
        {extra && <ConceptExtraPanel detail={detail} which={extra} onClose={() => setExtra(null)} />}
      </div>
      {schemaOpen && (
        <ConceptSchemaSheet detail={detail} onOpenCanvas={onOpenCanvas} onAssign={onAssign} onOpenJournal={onOpenJournal} onClose={() => setSchemaOpen(false)} />
      )}
    </div>
    </DetailGuideScope>
    </ConceptPaperProvider>
  );
}
