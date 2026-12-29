import { useMemo, useRef, useState } from 'react';
import { ConceptGraph } from '../../../../shared/src/therapy/conceptGraph/ConceptGraph';
import type { ClientDetail } from './clientSheetTypes';
import { useClientConceptGraph } from './useClientConceptGraph';
import { ConceptGraphToolbar } from './ConceptGraphToolbar';
import { ConceptFullscreenSheet, type SheetBack } from './ConceptFullscreenSheet';
import type { AssignPreset } from './assignTemplates';
import { workMarks } from '../../../../shared/src/therapy/sessionWork/sessionJournal';
import { useSessionWork } from './useSessionWork';
import { useConceptGuide } from './guide/useConceptGuide';
import { GuideMarksBlock } from './guide/marks/GuideMarksBlock';
import { guideMarkClient } from './guide/marks/useClientGuideMarks';
import { markCounts } from './guide/marks/guideMarkModel';

// Схема случая поверх вкладки (кнопка «Схема»): окном, «На весь экран» — листом; правки — useClientConceptGraph, тот же
// patchConcept, что у полей под листом: закрыли — поля уже новые. Картинка и холст — панель листа. Подсказки терапевту (#995): листы режима и техники встают после листа схемы,
// «Дать заданием» — onAssign, «Делали сегодня» — правкой связей графа, «журнал →» и холст закрывают лист (backRef).
export function ConceptSchemaSheet({ detail, onOpenCanvas, onAssign, onOpenJournal, onClose }: {
  detail: ClientDetail;
  onOpenCanvas?: (mapId: number) => void;
  onAssign?: (preset: AssignPreset) => void;
  onOpenJournal?: () => void;
  onClose: () => void;
}) {
  const graphRef = useRef<HTMLDivElement>(null);
  const [full, setFull] = useState(false);
  const backRef = useRef<SheetBack | null>(null);
  const g = useClientConceptGraph(detail, graphRef, onOpenCanvas && ((id) => { backRef.current?.(); onOpenCanvas(id); }));
  const work = useSessionWork(detail);
  const client = guideMarkClient(detail.selectedClient);
  const guide = useConceptGuide({
    onAssign, tasks: detail.clientTasks, onOpenJournal, under: backRef, plan: { clientId: detail.selectedClient?.urlCode },
    graph: { ...g.graphProps, workMarks: (from) => workMarks(work.entries, from), clientName: client?.name }, client,
  });
  // «Про клиента» (#1484): счётчик на узлах схемы и режима, блок «Из справочника» под схемой.
  const guideMarks = guide.marks?.marks;
  const counts = useMemo(() => markCounts(guideMarks ?? []), [guideMarks]);
  const { schemaIds, modeIds } = g.graphProps.source; const blank = schemaIds.length === 0 && modeIds.length === 0; // пустую ни скачать, ни перенести
  return (
    <>
      <ConceptFullscreenSheet
        title="Схема случая" closeLabel="Закрыть" onClose={onClose} backRef={backRef} floating={!full} page={full}
        toolbar={blank ? undefined : <ConceptGraphToolbar image={g.image} canvas={g.canvas} onFull={full ? undefined : () => setFull(true)} />}
      >
        <div ref={graphRef} className="tcp-graph"><ConceptGraph {...g.graphProps} guide={guide.actions} markCounts={counts} /></div>
        <GuideMarksBlock
          marks={guideMarks} onRemove={guide.marking.remove} client={client} onReload={guide.marks?.reload}
          blankGraph={blank}
        />
      </ConceptFullscreenSheet>
      {guide.sheets}
    </>
  );
}
