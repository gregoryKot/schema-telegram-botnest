import { useRef, useState, type ReactNode, type RefObject } from 'react';
import { api } from '../../../api';
import type { BetweenSessionsItem, TechniqueId } from '../../../../../shared/src/schemaTherapy/guide';
import type { ConceptGuideActions } from '../../../../../shared/src/therapy/conceptGraph/conceptGuide';
import type { GuideTask } from '../../../../../shared/src/therapy/conceptGraph/guideHistory';
import type { TechniqueJournalEntry } from '../../../../../shared/src/therapy/conceptGraph/techniqueJournal';
import type { SheetBack } from '../ConceptFullscreenSheet';
import type { AssignPreset } from '../assignTemplates';
import { usePlanDraft, type PlanFn } from './usePlanDraft';
import { guideAssignPreset } from './guideAssign';
import { betweenRubricSeed, sessionSeed, techniqueDraft } from './guidePlan';
import { guideJournal, type GuideGraph } from './guideJournal';
import { ConceptGuideSheets, type GuideOpen } from './ConceptGuideSheets';
import { CopingMarkSheet } from './CopingMarkSheet';
import { copingState, graphCopingTarget, type CopingCell } from './copingMark';
import type { SchemaCopingMarks } from './SchemaGuideSheet';
import { GuideMarkContext } from './marks/GuideSectionMark';
import { useClientGuideMarks, type GuideMarkClient } from './marks/useClientGuideMarks';
import { useGuideMarking } from './marks/useGuideMarking';
import { CONCEPT_GUIDE_ASSIGN_EVENT, CONCEPT_GUIDE_JOURNAL_ENTRY_EVENT, CONCEPT_GUIDE_JOURNAL_OPEN_EVENT, CONCEPT_GUIDE_MARK_DONE_EVENT, CONCEPT_GUIDE_MODE_OPEN_EVENT, CONCEPT_GUIDE_SCHEMA_OPEN_EVENT, CONCEPT_GUIDE_TECHNIQUE_OPEN_EVENT } from '../../../../../shared/src/share/analytics';
const CLOSED: GuideOpen = { sheet: null, technique: null };

/** Событие открытия листа режима, схемы и техники. */
export interface GuideOpenTrack { mode: () => void; schema: () => void; technique: () => void }
export const CONCEPT_TRACK: GuideOpenTrack = {
  mode: () => api.trackEvent(CONCEPT_GUIDE_MODE_OPEN_EVENT),
  schema: () => api.trackEvent(CONCEPT_GUIDE_SCHEMA_OPEN_EVENT),
  technique: () => api.trackEvent(CONCEPT_GUIDE_TECHNIQUE_OPEN_EVENT),
};

/**
 * Подсказки терапевту на сайте (#995): колбэки плашки «Обычно в методе»
 * (`actions` → ConceptGraph `guide`) и листы, которые они открывают (`sheets`
 * рисуются после схемы случая — и после её листа «Схема случая», на том же
 * слое). Лист техники из листа режима или схемы ложится поверх него,
 * «Закрыть» у техники возвращает к разделу. «Дать заданием» отдаёт пункт
 * наверх готовым шаблоном листа «Новое задание» (guideAssignPreset) — с
 * режима и со схемы одинаково: лист назначения режим или схему снаружи не
 * принимает; без onAssign кнопки нет. `tasks` — задания клиента для строк
 * «давали …»; `graph` — связи схемы случая и их правка: отметки «Делали
 * сегодня» (guideJournal), без него кнопки отметки нет. `onOpenJournal` —
 * «журнал →» за «делали …» (вкладка «Задания», блок «На сессиях»): сначала
 * закрываются листы — goBack нижнего открытого снимает и всё, что над ним
 * (`under` — лист «Схема случая» под листами подсказок), — затем переход;
 * без него ссылки нет. `openMark` — строка журнала техник: лист техники с
 * разделом и днём отметки; `anyOpen` — открыт ли какой-то лист. События — concept_guide_*
 * (src/analytics/concept-events.constants.ts), без меты; «Справочник»
 * передаёт свои (`track`), чтобы открытия не смешивались. `plan` — кнопки «В план» у рубрик листа и плашки, лист
 * выбора частей поверх: с `clientId` — в план этого клиента, без — терапевт выбирает клиентов.
 */
export function useConceptGuide({ onAssign, tasks, graph, track = CONCEPT_TRACK, onOpenJournal, under, plan, pickClient, client, over, onOpenConcern, onOpenNote }: {
  onAssign?: (preset: AssignPreset) => void;
  tasks?: readonly GuideTask[];
  graph?: GuideGraph;
  track?: GuideOpenTrack;
  onOpenJournal?: () => void;
  under?: RefObject<SheetBack | null>;
  plan?: { clientId?: string; onAdded?: () => void };
  /** «Про клиента» на копингах без карточки («Справочник»): лист выбора клиента. */
  pickClient?: boolean;
  /** «Про клиента» (#1484): справочник из карточки — отметки этого клиента; без него — выбор клиента. */
  client?: GuideMarkClient;
  /** Свои листы вызывающего (лист «Для терапевта»): поверх листов раздела, под листом отметки. */
  over?: (onPlan?: PlanFn) => ReactNode;
  /** Статья запроса из «Связано» режима и схемы («Справочник»); нет — группы «Запросы» на листах нет. */
  onOpenConcern?: (concernId: string) => void;
  /** Лист заметки «Для терапевта» из «Связано» режима, схемы и техники (рисует `over`); нет — группы нет. */
  onOpenNote?: (noteId: string) => void;
} = {}) {
  const [open, setOpen] = useState<GuideOpen>(CLOSED);
  const [cell, setCell] = useState<CopingCell | null>(null);
  const clientName = graph?.clientName;
  // «Про клиента» на стиле копинга (#1484): из карточки — сразу её клиент, из «Справочника» — выбор.
  const copingFor = clientName || pickClient ? (schemaId: string): SchemaCopingMarks => ({
    onMark: (style) => setCell({ schemaId, style }),
    clientName,
    marked: graph && ((style) => copingState(graph.source.schemaLinks, { schemaId, style }).marked),
  }) : undefined;
  const { planFrom, setDraft, sheet: planSheet } = usePlanDraft(plan);
  const marks = useClientGuideMarks(client);
  const marking = useGuideMarking(marks);
  const backRefs = { section: useRef<SheetBack | null>(null), technique: useRef<SheetBack | null>(null) };
  const leaveThen = (then: () => void) => {
    const back = under?.current ?? backRefs.section.current ?? backRefs.technique.current;
    if (back) back(then);
    else then();
  };
  const actions: ConceptGuideActions = {
    onOpenMode: (id) => {
      track.mode();
      setOpen({ sheet: { kind: 'mode', id }, technique: null });
    },
    onOpenSchema: (id) => {
      track.schema();
      setOpen({ sheet: { kind: 'schema', id }, technique: null });
    },
    onOpenConcern,
    onOpenNote,
    onOpenTechnique: (id, from) => {
      track.technique();
      setOpen((o) => ({ ...o, technique: { id, from } }));
    },
    onAssign: onAssign && ((item: BetweenSessionsItem) => {
      api.trackEvent(CONCEPT_GUIDE_ASSIGN_EVENT);
      onAssign(guideAssignPreset(item));
    }),
    onPlanSession: plan && ((t, from) => planFrom?.(sessionSeed(t), from)),
    onPlanBetween: plan && ((b, from) => planFrom?.(betweenRubricSeed(b), from)),
    tasks,
    onOpenJournal: onOpenJournal && (() => {
      api.trackEvent(CONCEPT_GUIDE_JOURNAL_OPEN_EVENT);
      leaveThen(onOpenJournal);
    }),
  };
  const journal = graph && guideJournal(graph, () => api.trackEvent(CONCEPT_GUIDE_MARK_DONE_EVENT));
  const sheets = (
    <>
      <GuideMarkContext.Provider value={marking.ctx}>
        <ConceptGuideSheets
          open={open} actions={actions} journal={journal} backRefs={backRefs}
          onPlan={planFrom} copingFor={copingFor}
          onPlanTechnique={plan && ((t) => setDraft(techniqueDraft(t)))}
          onCloseSheet={() => setOpen(CLOSED)} onCloseTechnique={() => setOpen((o) => ({ ...o, technique: null }))}
        />
        {over?.(planFrom)}
      </GuideMarkContext.Provider>
      {planSheet}
      {marking.node}
      {cell && copingFor && (
        <CopingMarkSheet cell={cell} fixed={graph && clientName ? graphCopingTarget(graph, clientName, cell) : undefined} onClose={() => setCell(null)} />
      )}
    </>
  );
  // id отметки — строка из данных; техники нет в библиотеке — лист не откроется (techniqueGuide → null).
  const openMark = ({ techniqueId, from, day }: TechniqueJournalEntry) => {
    api.trackEvent(CONCEPT_GUIDE_JOURNAL_ENTRY_EVENT);
    setOpen({ sheet: null, technique: { id: techniqueId as TechniqueId, from, day } });
  };
  const anyOpen = open.sheet !== null || open.technique !== null; // журнал держит листы, пока открыт лист снятой отметки
  return { actions, sheets, planFrom, openMark, anyOpen, marks, marking, markCoping: copingFor && ((c: CopingCell) => setCell(c)) };
}
