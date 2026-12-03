import { useMemo, useRef, useState } from 'react';
import { api } from '../../api';
import { ConceptGraph } from '../../../../shared/src/therapy/conceptGraph/ConceptGraph';
import type { ClientDetail } from './clientSheetTypes';
import { useClientConceptGraph } from './useClientConceptGraph';
import { ConceptGraphToolbar } from './ConceptGraphToolbar';
import { ConceptFullscreenSheet, type SheetBack } from './ConceptFullscreenSheet';
import { ConceptTabHead, type ConceptTabHeadProps } from './concept/ConceptTabHead';
import type { AssignPreset } from './assignTemplates';
import { workMarks } from '../../../../shared/src/therapy/sessionWork/sessionJournal';
import { useSessionWork } from './useSessionWork';
import { useConceptGuide } from './guide/useConceptGuide';
import { GuideMarksBlock } from './guide/marks/GuideMarksBlock';
import { guideMarkClient } from './guide/marks/useClientGuideMarks';
import { markCounts } from './guide/marks/guideMarkModel';
import { ConceptDigestGuide } from './concept/ConceptDigestGuide';
import type { OpenRequest } from '../../../../shared/src/therapy/conceptGraph/useOpenRequest';
import type { DigestRow } from '../../../../shared/src/therapy/conceptGraph/conceptDigestModel';

// Вид «Схема»: схема случая в потоке или, по «На весь экран», в листе; данные и правки —
// useClientConceptGraph, одни на оба места. Действия (картинка, весь экран, холст) в потоке уходят
// в меню шапки (head рисуется здесь ради graph), в листе — панель. Сводка digest (#902) — под шапкой.
// Подсказки терапевту (#995): листы режима и техники — после схемы, «Дать заданием» — onAssign,
// история «давали …» — по заданиям клиента, «Делали сегодня» — правкой связей графа, «журнал →» —
// onOpenJournal (вкладка «Задания»), листы до перехода закрываются, лист «На весь экран» — тоже.
export function ClientConceptGraph({ detail, onOpenCanvas, onAssign, onOpenJournal, head, digestRows, focus, onOpenRecord }: {
  detail: ClientDetail;
  onOpenCanvas?: (mapId: number) => void;
  onAssign?: (preset: AssignPreset) => void;
  onOpenJournal?: () => void;
  head: Omit<ConceptTabHeadProps, 'graph'>;
  digestRows: DigestRow[];
  /** Тап по схеме или режиму в «Коротко»: открыть редактор узла. */
  focus: OpenRequest;
  onOpenRecord: (kind: 'schema' | 'mode', id: string) => void;
}) {
  // Высота схемы в потоке, пока открыт лист (null — лист закрыт). Место держится
  // пустым, чтобы страница под листом не схлопнулась и после «Свернуть» не уехал скролл.
  const [held, setHeld] = useState<number | null>(null);
  const flowRef = useRef<HTMLDivElement>(null);
  const graphRef = useRef<HTMLDivElement>(null);
  const backRef = useRef<SheetBack | null>(null);
  const g = useClientConceptGraph(detail, graphRef, onOpenCanvas && ((id) => { backRef.current?.(); onOpenCanvas(id); }));
  const work = useSessionWork(detail);
  const client = guideMarkClient(detail.selectedClient);
  const guide = useConceptGuide({
    onAssign, tasks: detail.clientTasks, onOpenJournal, under: backRef, plan: { clientId: detail.selectedClient?.telegramId },
    graph: { ...g.graphProps, workMarks: (from) => workMarks(work.entries, from), clientName: client?.name }, client,
  });
  // «Про клиента» (#1484): счётчик на узлах схемы и режима, блок «Из справочника» под схемой.
  const guideMarks = guide.marks?.marks;
  const counts = useMemo(() => markCounts(guideMarks ?? []), [guideMarks]);
  const { source } = g.graphProps;
  const expand = () => {
    api.trackEvent('concept_graph_fullscreen');
    setHeld(flowRef.current?.offsetHeight ?? 0);
  };
  const graph = (
    <div ref={graphRef} className="tcp-graph"><ConceptGraph {...g.graphProps} guide={guide.actions} markCounts={counts} focus={focus} /></div>
  );
  return (
    <>
      <ConceptTabHead {...head} graph={{ image: g.image, canvas: g.canvas, expand }} />
      <ConceptDigestGuide rows={digestRows} guide={guide.actions} onPlan={guide.planFrom} onOpenRecord={onOpenRecord} />
      {held !== null ? (
        <>
          <div aria-hidden style={{ height: held }} />
          <ConceptFullscreenSheet
            title="Схема случая" closeLabel="Свернуть" onClose={() => setHeld(null)} backRef={backRef}
            toolbar={<ConceptGraphToolbar image={g.image} canvas={g.canvas} />}
          >
            {graph}
          </ConceptFullscreenSheet>
        </>
      ) : (
        <div ref={flowRef} style={{ minWidth: 0 }}>{graph}</div>
      )}
      <GuideMarksBlock
        marks={guideMarks} onRemove={guide.marking.remove} client={client} onReload={guide.marks?.reload}
        conceptEmpty={source.modeIds.length === 0 && source.schemaIds.length === 0}
      />
      {guide.sheets}
    </>
  );
}
